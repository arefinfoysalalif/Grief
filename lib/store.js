import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export const uid = () => crypto.randomBytes(9).toString('base64url');
export const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
// PINs are stored only as salted hashes.
export const hashPin = (username, pin) => sha('grief-pin:' + username.toLowerCase() + ':' + pin);
// Sender fingerprint: hashed, never shown to anyone. Only used for
// rate-limiting and owner/admin blocking. No name/IP is stored plain.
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
    rate: {}, loginFails: {}, pushSubs: [], vapid: null, bannedFps: [],
  };
  if (demo) {
    // Demo-only data (never seeded when Supabase is connected):
    // login username "demo", PIN 1234. Admin code in demo: "demo-admin"
    // (only when ADMIN_CODE env is unset AND demo mode — see README).
    const now = Date.now();
    const H = 3600e3, D = 86400e3;
    s.users.push(userDefaults({
      id: 'u-demo', username: 'demo', displayName: 'Demo',
      bio: 'নাম ছাড়া মনের কথা শুনতে ভালো লাগে। যা বলতে পারোনি, এখানে বলো।',
      avatarColor: '#8c2f39', theme: 'wax-rose',
      prompt: 'আমাকে নিয়ে তোমার মনে কী আছে, যা মুখে বলতে পারোনি?',
      pinHash: hashPin('demo', '1234'), createdAt: now - 30 * D,
      customBlocked: [],
    }));
    s.users.push(userDefaults({
      id: 'u-rafi', username: 'rafi', displayName: 'Rafi',
      bio: 'চিঠি পড়তে ভালোবাসি।',
      avatarColor: '#1d4e5e', theme: 'midnight',
      prompt: 'আমাকে একটা সত্যি কথা বলো — নাম ছাড়াই।',
      pinHash: hashPin('rafi', '1234'), createdAt: now - 20 * D,
    }));
    const L = (o) => ({
      id: uid(), read: false, reported: false, reply: '', published: false,
      favourite: false, archived: false, flagged: false, toxicity: 0,
      selfHarm: false, reactions: {}, ...o,
    });
    s.letters.push(
      L({ to: 'demo', body: 'তুমি জানো না আমি কে। শুধু এটুকু বলি — তোমার হাসিটা দেখলে দিনটা ভালো হয়ে যায়।', mood: 'ভালোবাসা', fp: 'demo1', createdAt: now - 1 * H }),
      L({ to: 'demo', body: 'সেদিন sorry বলতে পারিনি। আজ এই চিঠিতে বললাম — আমাকে মাফ করে দিও।', mood: 'ক্ষমা চাই', fp: 'demo2', createdAt: now - 3 * H }),
      L({
        to: 'demo', body: 'তুমি হয়তো জানোই না, কিন্তু কঠিন সময়ে তোমার একটা কথাই আমাকে ধরে রেখেছিল। ধন্যবাদ।',
        mood: 'ধন্যবাদ', fp: 'demo3', createdAt: now - 1 * D, read: true, favourite: true,
        reply: 'তুমি যেই হও — তোমার এই চিঠিটা আমার দিন বানিয়ে দিল। পাশে আছি।',
        replyAt: now - 20 * H, published: true, publishedAt: now - 20 * H,
        reactions: { bujhlam: 4, pashe: 7, shokto: 2 },
      }),
      L({ to: 'demo', body: 'আজ তোমাকে খুব মনে পড়ছিল। পুরনো গানটা শুনলেই তোমার কথা মনে আসে।', mood: 'তোমাকে মনে পড়ে', fp: 'demo4', createdAt: now - 2 * D, read: true }),
      L({ to: 'demo', body: 'একটা কথা অনেকদিন বুকে চেপে রেখেছি — সেদিন আমি ভুল ছিলাম, তুমি ঠিক ছিলে।', mood: 'না-বলা কথা', fp: 'demo5', createdAt: now - 3 * D, read: true, archived: true }),
      L({
        to: 'demo', body: 'তুমি বাজে একটা মানুষ, সবাই জানে।', mood: 'রাগ', fp: 'demo6',
        createdAt: now - 5 * H, flagged: true, toxicity: 6,
      }),
      L({ to: 'demo', body: 'বিদায় বলাটা সহজ ছিল না। ভালো থেকো, যেখানেই থাকো।', mood: 'বিদায়', fp: 'demo7', createdAt: now - 5 * D, read: true }),
      L({
        to: 'rafi', body: 'নিজের কাছে চিঠি: তুমি যতটা ভাবো, তার চেয়ে অনেক বেশি শক্ত তুমি।',
        mood: 'নিজের কাছে চিঠি', fp: 'demo8', createdAt: now - 6 * H, read: true,
        reply: 'এটা পড়ে চোখে পানি এসে গেল। ধন্যবাদ, অজানা বন্ধু।',
        replyAt: now - 5 * H, published: true, publishedAt: now - 5 * H,
        reactions: { bujhlam: 9, pashe: 12, shokto: 5 },
      }),
      L({ to: 'rafi', body: 'তোমার গান শুনলে মন ভালো হয়ে যায়, এটা কখনো বলা হয়নি।', mood: 'ভালোবাসা', fp: 'demo9', createdAt: now - 2 * H }),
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
  if (!('vapid' in s)) s.vapid = null;
  s.users.forEach(userDefaults);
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
