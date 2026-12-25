import * as webpush from 'web-push';

// Web Push (same pattern as OurMealCalculation): VAPID keys are generated
// once and persisted inside app state (state.vapid) — no env vars needed.
// The private key never leaves the server; clients get the public key.
export function ensureVapid(s) {
  if (!s.vapid || !s.vapid.publicKey || !s.vapid.privateKey) {
    s.vapid = webpush.generateVAPIDKeys();
    return true; // caller should saveState
  }
  return false;
}

// Push to one user's subscriptions. Never throws.
// Returns dead endpoints (404/410) so the caller can prune + save.
export async function sendPushToUser(s, userId, payload) {
  const dead = [];
  try {
    const subs = (s.pushSubs || []).filter((x) => x.userId === userId);
    if (!subs.length || !s.vapid) return dead;
    webpush.setVapidDetails(
      'mailto:grief@example.com',
      s.vapid.publicKey, s.vapid.privateKey,
    );
    const body = JSON.stringify({
      title: payload.title || 'Grief — Say it without your name',
      body: String(payload.body || '').slice(0, 180),
      url: payload.url || '/inbox',
    });
    await Promise.allSettled(subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys }, body, { TTL: 86400 },
        );
      } catch (e) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) dead.push(sub.endpoint);
      }
    }));
  } catch { /* push must never break the main action */ }
  return dead;
}
