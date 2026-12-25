import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export const uid = () => crypto.randomBytes(9).toString('base64url');
export const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
// Sender fingerprint: hashed, never shown to anyone. Only used for
// rate-limiting and owner/admin blocking. No name/IP is stored plain.
// Passwords: scrypt with per-user salt, stored as salt:hash. Never plain.
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(String(password), salt, 64).toString('hex');
}
export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const calc = crypto.scryptSync(String(password), salt, 64);
  return crypto.timingSafeEqual(calc, Buffer.from(hash, 'hex'));
}
export const fingerprint = (ip, ua) => sha('grief-fp:' + ip + '|' + ua).slice(0, 32);

const hasSupabase = () =>
  !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const demoMode = () => !hasSupabase();

export function serviceClient() {
  if (!hasSupabase()) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

// Defaults for a user record (also used to backfill older state).
export function userDefaults(u) {
  u.displayName = u.displayName || u.username || 'Grief';
  u.bio = u.bio || '';
  u.avatar = u.avatar || null; // data URL (<=200KB) or Google photo URL
  u.avatarColor = u.avatarColor || '#c9a24b';
  u.theme = u.theme || 'ink-gold';
  u.prompt = u.prompt || '';
  u.blocked = u.blocked || [];
  u.customBlocked = u.customBlocked || [];
  u.paused = !!u.paused;
  u.privateMode = !!u.privateMode;
  u.banned = !!u.banned;
  u.premium = !!u.premium;
  u.prefs = { push: true, email: true, ...(u.prefs || {}) };
  return u;
}

export function seedState(demo = false) {
  const s = {
    users: [], letters: [], reports: [], sessions: {}, adminSessions: {},
    friendships: [], messages: [],
    rate: {}, loginFails: {}, pushSubs: [], vapid: null, bannedFps: [],
  };
  if (demo) {
    // Demo-only data (never seeded when Supabase is connected):
    // demo sign-in username "demo" / "rafi", password "demo1234".
    // Admin code in demo: "demo-admin" (only when ADMIN_CODE env is
    // unset AND demo mode — see README).
    const now = Date.now();
    const H = 3600e3, D = 86400e3;
    s.users.push(userDefaults({
      id: 'u-demo', username: 'demo', displayName: 'Demo',
      bio: 'I love hearing the words people never say out loud. Say it here.',
      avatarColor: '#8c2f39', theme: 'wax-rose',
      prompt: 'What have you always wanted to tell me, but never could?',
      passwordHash: hashPassword('demo1234'), email: 'demo@example.com', createdAt: now - 30 * D,
      customBlocked: [],
    }));
    s.users.push(userDefaults({
      id: 'u-rafi', username: 'rafi', displayName: 'Rafi',
      bio: 'I love reading letters.',
      avatarColor: '#1d4e5e', theme: 'midnight',
      prompt: 'Tell me one true thing — anonymously.',
      passwordHash: hashPassword('demo1234'), email: 'rafi@example.com', createdAt: now - 20 * D,
    }));
    const L = (o) => ({
      id: uid(), read: false, reported: false, reply: '', published: false,
      favourite: false, archived: false, flagged: false, toxicity: 0,
      selfHarm: false, reactions: {}, ...o,
    });
    s.letters.push(
      L({ to: 'demo', body: 'You do not know who I am. I just wanted to say — your smile makes my whole day better.', mood: 'Love', fp: 'demo1', createdAt: now - 1 * H }),
      L({ to: 'demo', body: 'I could not say sorry that day. So I am saying it here — please forgive me.', mood: 'Apology', fp: 'demo2', createdAt: now - 3 * H }),
      L({
        to: 'demo', body: 'You may never know this, but one thing you said kept me going through a hard time. Thank you.',
        mood: 'Thank you', fp: 'demo3', createdAt: now - 1 * D, read: true, favourite: true,
        reply: 'Whoever you are — your letter made my day. I am right here with you.',
        replyAt: now - 20 * H, published: true, publishedAt: now - 20 * H,
        reactions: { bujhlam: 4, pashe: 7, shokto: 2 },
      }),
      L({ to: 'demo', body: 'I missed you a lot today. That old song always brings you back to me.', mood: 'Miss you', fp: 'demo4', createdAt: now - 2 * D, read: true }),
      L({ to: 'demo', body: 'I have carried this for a long time — that day, I was wrong and you were right.', mood: 'Unsaid words', fp: 'demo5', createdAt: now - 3 * D, read: true, archived: true }),
      L({
        to: 'demo', body: 'You are a terrible person, everyone knows it.', mood: 'Anger', fp: 'demo6',
        createdAt: now - 5 * H, flagged: true, toxicity: 6,
      }),
      L({ to: 'demo', body: 'Saying goodbye was never easy. Take care, wherever you are.', mood: 'Goodbye', fp: 'demo7', createdAt: now - 5 * D, read: true }),
      L({
        to: 'rafi', body: 'A letter to myself: you are so much stronger than you think.',
        mood: 'Letter to myself', fp: 'demo8', createdAt: now - 6 * H, read: true,
        reply: 'This brought tears to my eyes. Thank you, unknown friend.',
        replyAt: now - 5 * H, published: true, publishedAt: now - 5 * H,
        reactions: { bujhlam: 9, pashe: 12, shokto: 5 },
      }),
      L({ to: 'rafi', body: 'Your singing always lifts my mood. I never told you that.', mood: 'Love', fp: 'demo9', createdAt: now - 2 * H }),
    );
    s.friendships.push({ id: uid(), from: 'rafi', to: 'demo', status: 'accepted', createdAt: now - 10 * D });
    s.messages.push(
      { id: uid(), from: 'rafi', to: 'demo', body: 'Hey! Your wall letters are beautiful.', read: true, createdAt: now - 2 * H },
      { id: uid(), from: 'demo', to: 'rafi', body: 'Thank you! Send me an anonymous one too sometime.', read: true, createdAt: now - 1 * H },
    );
    s.reports.push({
      id: uid(), type: 'letter', letterId: s.letters[5].id, username: 'demo',
      reason: 'hostile', fp: 'demo-owner', status: 'open', createdAt: now - 4 * H,
    });
  }
  return s;
}

export function normalizeState(s) {
  if (!s || typeof s !== 'object') return seedState(demoMode());
  s.users = s.users || [];
  s.letters = s.letters || [];
  s.reports = s.reports || [];
  s.sessions = s.sessions || {};
  s.adminSessions = s.adminSessions || {};
  s.rate = s.rate || {};
  s.loginFails = s.loginFails || {};
  s.pushSubs = s.pushSubs || [];
  s.bannedFps = s.bannedFps || [];
  s.friendships = s.friendships || [];
  s.messages = s.messages || [];
  if (!('vapid' in s)) s.vapid = null;
  s.users.forEach((u) => { delete u.pinHash; userDefaults(u); });
  s.letters.forEach((l) => {
    l.reply = l.reply || '';
    l.published = !!l.published;
    l.favourite = !!l.favourite;
    l.archived = !!l.archived;
    l.flagged = !!l.flagged;
    l.reactions = l.reactions || {};
  });
  return s;
}

// Whole app state is one JSON document in app_state (id=1), written only
// from the server with the service-role key. Without env vars it runs in
// in-memory demo mode (resets on restart/redeploy) and is labelled as such.
export async function loadState() {
  if (!hasSupabase()) {
    if (!globalThis.__griefState) globalThis.__griefState = seedState(true);
    return normalizeState(globalThis.__griefState);
  }
  const sb = serviceClient();
  const { data, error } = await sb.from('app_state').select('data').eq('id', 1).maybeSingle();
  if (error) throw new Error('Supabase load failed: ' + error.message);
  if (!data) {
    const s = seedState(false);
    const { error: e2 } = await sb.from('app_state').insert({ id: 1, data: s });
    if (e2) throw new Error('Supabase seed failed: ' + e2.message);
    return s;
  }
  return normalizeState(data.data);
}

export async function saveState(state) {
  const now = Date.now();
  for (const bag of [state.sessions, state.adminSessions]) {
    Object.keys(bag || {}).forEach((t) => {
      if (!bag[t] || bag[t].exp < now) delete bag[t];
    });
  }
  Object.keys(state.rate || {}).forEach((k) => {
    state.rate[k] = state.rate[k].filter((ts) => now - ts < 86400e3);
    if (!state.rate[k].length) delete state.rate[k];
  });
  if (!hasSupabase()) { globalThis.__griefState = state; return; }
  const sb = serviceClient();
  const { error } = await sb.from('app_state')
    .upsert({ id: 1, data: state, updated_at: new Date().toISOString() });
  if (error) throw new Error('Supabase save failed: ' + error.message);
}
