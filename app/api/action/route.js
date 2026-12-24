import { NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  loadState, saveState, demoMode, uid, sha, hashPin, fingerprint,
  serviceClient, userDefaults,
} from '../../../lib/store';
import {
  toxicityScore, findContactInfo, hasSelfHarmSignal, matchesCustomWords,
} from '../../../lib/filter';
import { CATEGORIES, THEMES, REACTIONS, dailyPrompt } from '../../../lib/themes';
import { ensureVapid, sendPushToUser } from '../../../lib/push';
import { sendNewLetterEmail } from '../../../lib/notify';

export const dynamic = 'force-dynamic';

const RESERVED = new Set([
  'inbox', 'api', 'admin', 'grief', 'login', 'signup', 'about', 'help',
  'wall', 'settings', 'onboarding', 'privacy', 'terms', 'auth',
  'manifest.webmanifest', 'sw.js', 'icon', 'apple-icon', 'icons',
  'sitemap.xml', 'robots.txt',
]);
const USERNAME_RE = /^[a-z][a-z0-9_.]{2,19}$/;
const MAX_LEN = 1000;

const ok = (data) => NextResponse.json({ ok: true, demo: demoMode(), ...data });
const err = (msg, status = 400) => NextResponse.json({ ok: false, error: msg }, { status });

const findUser = (s, username) =>
  s.users.find((u) => u.username && u.username === String(username || '').trim().toLowerCase());

function newSession(s, userId) {
  const token = crypto.randomBytes(24).toString('base64url');
  s.sessions[sha('grief-token:' + token)] = { userId, exp: Date.now() + 30 * 86400e3 };
  return token;
}
function sessionUser(s, token) {
  if (!token) return null;
  const sess = s.sessions[sha('grief-token:' + token)];
  if (!sess || sess.exp < Date.now()) return null;
  return s.users.find((u) => u.id === sess.userId) || null;
}
function isAdmin(s, token) {
  if (!token) return false;
  const sess = s.adminSessions[sha('grief-admin:' + token)];
  return !!sess && sess.exp > Date.now();
}

const myProfile = (u) => ({
  id: u.id, username: u.username, displayName: u.displayName, bio: u.bio,
  avatar: u.avatar, avatarColor: u.avatarColor, theme: u.theme,
  prompt: u.prompt, email: u.email || null, hasPin: !!u.pinHash,
  hasGoogle: !!u.googleSub, paused: u.paused, privateMode: u.privateMode,
  premium: u.premium, prefs: u.prefs, customBlocked: u.customBlocked,
  createdAt: u.createdAt, needsOnboarding: !u.username,
});

const ownerLetter = (user) => (l) => ({
  id: l.id, body: l.body, mood: l.mood, read: !!l.read,
  reported: !!l.reported, createdAt: l.createdAt,
  reply: l.reply || '', replyAt: l.replyAt || null,
  published: !!l.published, favourite: !!l.favourite,
  archived: !!l.archived, flagged: !!l.flagged,
  toxicity: l.toxicity || 0, selfHarm: !!l.selfHarm,
  reactions: l.reactions || {},
  // fp is never exposed; only whether this sender is already blocked.
  // No hints about who sent it — ever.
  senderBlocked: user.blocked.includes(l.fp),
});

const wallLetter = (s) => (l) => {
  const owner = findUser(s, l.to);
  return {
    id: l.id, body: l.body, mood: l.mood, reply: l.reply || '',
    createdAt: l.createdAt, publishedAt: l.publishedAt || l.createdAt,
    reactions: l.reactions || {},
    owner: owner ? {
      username: owner.username, displayName: owner.displayName,
      avatar: owner.avatar, avatarColor: owner.avatarColor, theme: owner.theme,
    } : null,
  };
};

function validAvatar(a) {
  if (a === null || a === '') return true;
  if (typeof a !== 'string') return false;
  if (/^data:image\/(jpeg|png|webp);base64,/.test(a)) return a.length <= 280000; // ~200KB
  if (/^https:\/\//.test(a)) return a.length <= 500;
  return false;
}

function applyProfileFields(user, body) {
  if (body.displayName !== undefined)
    user.displayName = String(body.displayName).trim().slice(0, 40) || user.displayName;
  if (body.bio !== undefined) user.bio = String(body.bio).trim().slice(0, 160);
  if (body.avatar !== undefined) {
    if (!validAvatar(body.avatar)) return 'ছবিটা অনেক বড় — ছোট ছবি দাও (সর্বোচ্চ ~200KB)';
    user.avatar = body.avatar || null;
  }
  if (body.avatarColor !== undefined)
    user.avatarColor = String(body.avatarColor).slice(0, 16);
  if (body.theme !== undefined) {
    const t = THEMES.find((x) => x.id === body.theme);
    if (!t) return 'Theme ঠিক নেই';
    if (t.premium && !user.premium) return 'এই theme-টা Premium — শীঘ্রই আসছে';
    user.theme = t.id;
  }
  if (body.prompt !== undefined) user.prompt = String(body.prompt).trim().slice(0, 140);
  return null;
}

function rateHit(s, key, now, hourMax, dayMax) {
  const stamps = (s.rate[key] || []).filter((ts) => now - ts < 86400e3);
  if (stamps.filter((ts) => now - ts < 3600e3).length >= hourMax) return true;
  if (dayMax && stamps.length >= dayMax) return true;
  stamps.push(now);
  s.rate[key] = stamps;
  return false;
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const { action } = body;
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
    const ua = req.headers.get('user-agent') || '';
    const fp = fingerprint(ip, ua);
    const origin = req.headers.get('origin') || '';
    const s = await loadState();
    const now = Date.now();

    // ---------------- public ----------------
    if (action === 'checkUsername') {
      const username = String(body.username || '').trim().toLowerCase();
      if (!USERNAME_RE.test(username) || RESERVED.has(username))
        return ok({ available: false, reason: '3–20 অক্ষর, English ছোট হাতের, শুরুতে letter' });
      return ok({ available: !findUser(s, username) });
    }

    if (action === 'createAccount') {
      const username = String(body.username || '').trim().toLowerCase();
      const pin = String(body.pin || '');
      if (!body.ageConfirmed) return err('Grief ব্যবহার করতে বয়স 16+ হতে হবে — checkbox-টা দাও');
      if (!USERNAME_RE.test(username) || RESERVED.has(username))
        return err('Username ঠিক নেই — 3–20 অক্ষর, English ছোট হাতের, শুরুতে letter');
      if (findUser(s, username)) return err('এই username আগেই নেওয়া হয়েছে, অন্যটা try করো');
      if (!/^\d{4,8}$/.test(pin)) return err('PIN হবে 4–8 সংখ্যার');
      const user = userDefaults({
        id: uid(), username,
        displayName: String(body.displayName || '').trim().slice(0, 40) || username,
        pinHash: hashPin(username, pin), createdAt: now, blocked: [],
      });
      s.users.push(user);
      const token = newSession(s, user.id);
      await saveState(s);
      return ok({ token, username, displayName: user.displayName, needsOnboarding: false });
    }

    if (action === 'login') {
      const username = String(body.username || '').trim().toLowerCase();
      const pin = String(body.pin || '');
      const fails = s.loginFails[fp] || { count: 0, until: 0 };
      if (fails.until > now) return err('অনেকবার ভুল PIN — কিছুক্ষণ পর আবার try করো', 429);
      const user = findUser(s, username);
      if (!user || !user.pinHash || user.pinHash !== hashPin(username, pin)) {
        fails.count += 1;
        if (fails.count >= 5) { fails.until = now + 15 * 60e3; fails.count = 0; }
        s.loginFails[fp] = fails;
        await saveState(s);
        return err('Username বা PIN ভুল', 401);
      }
      if (user.banned) return err('এই account-টা বন্ধ করা হয়েছে', 403);
      delete s.loginFails[fp];
      const token = newSession(s, user.id);
      await saveState(s);
      return ok({ token, username, displayName: user.displayName, needsOnboarding: !user.username });
    }

    if (action === 'googleLogin') {
      // Verify the Supabase access token server-side with the service
      // client; never trust client-supplied identity fields.
      const sb = serviceClient();
      if (!sb || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
        return err('Google sign-in এখনো configure করা হয়নি — PIN দিয়ে চালিয়ে যাও', 503);
      const accessToken = String(body.accessToken || '');
      if (!accessToken) return err('Google session পাওয়া যায়নি', 401);
      const { data, error } = await sb.auth.getUser(accessToken);
      if (error || !data || !data.user) return err('Google login যাচাই করা গেল না — আবার try করো', 401);
      const g = data.user;
      const email = (g.email || '').toLowerCase() || null;
      let user = s.users.find((u) => u.googleSub === g.id)
        || (email && s.users.find((u) => (u.email || '').toLowerCase() === email));
      if (!user) {
        const meta = g.user_metadata || {};
        user = userDefaults({
          id: uid(), username: null,
          displayName: String(meta.full_name || meta.name || 'Grief').slice(0, 40),
          avatar: meta.avatar_url || meta.picture || null,
          googleSub: g.id, email, pinHash: null, createdAt: now, blocked: [],
        });
        s.users.push(user);
      } else {
        user.googleSub = g.id;
        if (email) user.email = email;
      }
      if (user.banned) return err('এই account-টা বন্ধ করা হয়েছে', 403);
      const token = newSession(s, user.id);
      await saveState(s);
      return ok({
        token, username: user.username, displayName: user.displayName,
        needsOnboarding: !user.username,
      });
    }

    if (action === 'publicProfile') {
      const user = findUser(s, body.username);
      if (!user || user.banned) return err('এই link-এর মানুষটাকে পাওয়া যাচ্ছে না', 404);
      const letters = s.letters.filter((l) => l.to === user.username);
      return ok({
        username: user.username, displayName: user.displayName, bio: user.bio,
        avatar: user.avatar, avatarColor: user.avatarColor, theme: user.theme,
        prompt: user.prompt, premium: user.premium, paused: user.paused,
        letterCount: user.privateMode ? null : letters.length,
        dailyPrompt: dailyPrompt(now),
        published: letters
          .filter((l) => l.published && !l.selfHarm)
          .sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0))
          .slice(0, 10).map(wallLetter(s)),
      });
    }

    if (action === 'sendLetter') {
      const user = findUser(s, body.username);
      if (!user || user.banned) return err('এই link-এর মানুষটাকে পাওয়া যাচ্ছে না', 404);
      // Captcha-lite: honeypot field must stay empty + minimum time on page.
      if (body.website) return err('আবার try করো', 400);
      const startedAt = Number(body.startedAt || 0);
      if (!startedAt || now - startedAt < 1500 || now - startedAt > 2 * 3600e3)
        return err('একটু সময় নিয়ে লিখো, তারপর পাঠাও', 400);
      if (user.paused)
        return err(user.displayName + ' এখন চিঠি নেওয়া বন্ধ রেখেছে — পরে আবার এসো', 403);
      const text = String(body.body || '').trim();
      const mood = CATEGORIES.includes(body.mood) ? body.mood : 'অন্য';
      if (text.length < 2) return err('চিঠিতে কিছু লিখো আগে');
      if (text.length > MAX_LEN) return err(`চিঠি সর্বোচ্চ ${MAX_LEN} অক্ষরের হবে`);
      if (s.bannedFps.includes(fp) || user.blocked.includes(fp))
        return err('দুঃখিত, এই link-এ তোমার চিঠি এখন নেওয়া হচ্ছে না', 403);
      const selfHarm = hasSelfHarmSignal(text);
      const tox = toxicityScore(text);
      if (tox.level === 'reject' && !selfHarm)
        return err('এই ভাষায় চিঠি পাঠানো যাবে না — মনের কথা সুন্দর করে লিখো');
      if (findContactInfo(text))
        return err('চিঠিতে ফোন/bKash/Nagad নম্বর, email, link বা social handle দেওয়া যাবে না — নাম ছাড়াই থাকুক');
      if (matchesCustomWords(text, user.customBlocked))
        return err('এই চিঠিটা পাঠানো যাচ্ছে না — অন্যভাবে লিখে দেখো');
      // Rate limits: per sender, per sender->recipient, per recipient.
      if (rateHit(s, fp, now, 5, 20) || rateHit(s, fp + '->' + user.username, now, 3, 10)
        || rateHit(s, 'recv:' + user.username, now, 30, 200)) {
        await saveState(s);
        return err('একটু ধীরে — কিছুক্ষণ পর আবার চিঠি পাঠাও', 429);
      }
      const letter = {
        id: uid(), to: user.username, body: text, mood,
        read: false, reported: false, fp, createdAt: now,
        reply: '', published: false, favourite: false, archived: false,
        flagged: tox.level === 'flag' || selfHarm,
        toxicity: tox.score, selfHarm, reactions: {},
      };
      s.letters.push(letter);
      await saveState(s);
      // Notify owner (push + optional email). Never blocks delivery.
      try {
        if (user.prefs.push !== false) {
          ensureVapid(s);
          const dead = await sendPushToUser(s, user.id, {
            body: 'তোমার খামে নতুন একটা নাম-ছাড়া চিঠি এসেছে 💌',
            url: '/inbox',
          });
          if (dead.length) {
            s.pushSubs = s.pushSubs.filter((x) => !dead.includes(x.endpoint));
            await saveState(s);
          }
        }
        await sendNewLetterEmail(user, origin);
      } catch {}
      return ok({ sent: true, selfHarm });
    }

    if (action === 'wall') {
      const mood = CATEGORIES.includes(body.mood) ? body.mood : null;
      const published = s.letters.filter((l) => {
        if (!l.published || l.selfHarm) return false;
        const owner = findUser(s, l.to);
        return owner && !owner.banned && !owner.privateMode;
      });
      const trending = {};
      published.forEach((l) => { trending[l.mood] = (trending[l.mood] || 0) + 1; });
      const list = published
        .filter((l) => !mood || l.mood === mood)
        .sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0))
        .slice(0, 60).map(wallLetter(s));
      return ok({
        letters: list,
        trending: Object.entries(trending)
          .map(([m, count]) => ({ mood: m, count }))
          .sort((a, b) => b.count - a.count),
        dailyPrompt: dailyPrompt(now),
      });
    }

    if (action === 'reactWall') {
      const reaction = REACTIONS.find((r) => r.id === body.reaction);
      const l = s.letters.find((x) => x.id === body.id && x.published && !x.selfHarm);
      if (!reaction || !l) return err('চিঠিটা পাওয়া যাচ্ছে না', 404);
      l.reactedBy = l.reactedBy || {};
      const prev = l.reactedBy[fp];
      l.reactions = l.reactions || {};
      if (prev === reaction.id) {
        delete l.reactedBy[fp];
        l.reactions[reaction.id] = Math.max(0, (l.reactions[reaction.id] || 1) - 1);
      } else {
        if (prev) l.reactions[prev] = Math.max(0, (l.reactions[prev] || 1) - 1);
        l.reactedBy[fp] = reaction.id;
        l.reactions[reaction.id] = (l.reactions[reaction.id] || 0) + 1;
      }
      await saveState(s);
      return ok({ reactions: l.reactions, mine: l.reactedBy[fp] || null });
    }

    if (action === 'reportProfile' || action === 'reportWallLetter') {
      let username = String(body.username || '').trim().toLowerCase();
      let letterId = null;
      if (action === 'reportWallLetter') {
        const l = s.letters.find((x) => x.id === body.id && x.published);
        if (!l) return err('চিঠিটা পাওয়া যাচ্ছে না', 404);
        username = l.to; letterId = l.id;
      } else if (!findUser(s, username)) {
        return err('Profile পাওয়া যাচ্ছে না', 404);
      }
      const dup = s.reports.some((r) =>
        r.status === 'open' && r.fp === fp && r.username === username
        && r.letterId === letterId && r.type === (letterId ? 'wall' : 'profile'));
      if (!dup) {
        s.reports.push({
          id: uid(), type: letterId ? 'wall' : 'profile', letterId, username,
          reason: String(body.reason || '').slice(0, 200),
          fp, status: 'open', createdAt: now,
        });
        await saveState(s);
      }
      return ok({ reported: true });
    }

    // ---------------- admin ----------------
    if (action === 'adminLogin') {
      const code = process.env.ADMIN_CODE || (demoMode() ? 'demo-admin' : null);
      if (!code) return err('Admin এখনো configure করা হয়নি (ADMIN_CODE env দাও)', 503);
      const key = 'admin:' + fp;
      const fails = s.loginFails[key] || { count: 0, until: 0 };
      if (fails.until > now) return err('অনেকবার ভুল code — পরে try করো', 429);
      if (String(body.code || '') !== code) {
        fails.count += 1;
        if (fails.count >= 5) { fails.until = now + 15 * 60e3; fails.count = 0; }
        s.loginFails[key] = fails;
        await saveState(s);
        return err('Admin code ভুল', 401);
      }
      delete s.loginFails[key];
      const token = crypto.randomBytes(24).toString('base64url');
      s.adminSessions[sha('grief-admin:' + token)] = { exp: now + 12 * 3600e3 };
      await saveState(s);
      return ok({ adminToken: token });
    }

    if (String(action || '').startsWith('admin')) {
      if (!isAdmin(s, body.adminToken)) return err('Admin login লাগবে', 401);
      const dayStart = now - (now % 86400e3);
      if (action === 'adminStats') {
        return ok({
          stats: {
            users: s.users.length,
            letters: s.letters.length,
            published: s.letters.filter((l) => l.published).length,
            openReports: s.reports.filter((r) => r.status === 'open').length,
            todayLetters: s.letters.filter((l) => l.createdAt >= dayStart).length,
            todayUsers: s.users.filter((u) => u.createdAt >= dayStart).length,
            bannedUsers: s.users.filter((u) => u.banned).length,
            bannedFps: s.bannedFps.length,
            pushSubs: s.pushSubs.length,
          },
        });
      }
      if (action === 'adminUsers') {
        const q = String(body.q || '').toLowerCase();
        return ok({
          users: s.users
            .filter((u) => !q || (u.username || '').includes(q)
              || u.displayName.toLowerCase().includes(q) || (u.email || '').includes(q))
            .sort((a, b) => b.createdAt - a.createdAt).slice(0, 200)
            .map((u) => ({
              id: u.id, username: u.username, displayName: u.displayName,
              email: u.email || null, banned: u.banned, premium: u.premium,
              createdAt: u.createdAt,
              letters: s.letters.filter((l) => l.to === u.username).length,
            })),
        });
      }
      if (action === 'adminBanUser' || action === 'adminDeleteUser') {
        const u = s.users.find((x) => x.id === body.id);
        if (!u) return err('User পাওয়া যাচ্ছে না', 404);
        if (action === 'adminBanUser') u.banned = body.banned !== false;
        else {
          s.users = s.users.filter((x) => x.id !== u.id);
          s.letters = s.letters.filter((l) => l.to !== u.username);
          s.pushSubs = s.pushSubs.filter((x) => x.userId !== u.id);
          Object.keys(s.sessions).forEach((t) => {
            if (s.sessions[t].userId === u.id) delete s.sessions[t];
          });
        }
        await saveState(s);
        return ok({});
      }
      if (action === 'adminLetters') {
        const q = String(body.q || '').toLowerCase();
        return ok({
          letters: s.letters
            .filter((l) => !q || l.body.toLowerCase().includes(q) || l.to.includes(q))
            .sort((a, b) => b.createdAt - a.createdAt).slice(0, 200)
            .map((l) => ({
              id: l.id, to: l.to, body: l.body, mood: l.mood,
              createdAt: l.createdAt, published: !!l.published,
              flagged: !!l.flagged, toxicity: l.toxicity || 0,
              reported: !!l.reported, selfHarm: !!l.selfHarm,
            })),
        });
      }
      if (action === 'adminDeleteLetter') {
        s.letters = s.letters.filter((l) => l.id !== body.id);
        await saveState(s);
        return ok({});
      }
      if (action === 'adminReports') {
        return ok({
          reports: s.reports
            .sort((a, b) => b.createdAt - a.createdAt).slice(0, 200)
            .map((r) => {
              const l = r.letterId ? s.letters.find((x) => x.id === r.letterId) : null;
              return {
                ...r, fp: undefined,
                letter: l ? { id: l.id, body: l.body, mood: l.mood, to: l.to } : null,
              };
            }),
        });
      }
      if (action === 'adminResolveReport' || action === 'adminReportAction') {
        const r = s.reports.find((x) => x.id === body.id);
        if (!r) return err('Report পাওয়া যাচ্ছে না', 404);
        const act = body.act || 'resolve';
        const l = r.letterId ? s.letters.find((x) => x.id === r.letterId) : null;
        if (act === 'deleteLetter' && l) s.letters = s.letters.filter((x) => x.id !== l.id);
        if (act === 'unpublish' && l) l.published = false;
        if (act === 'banSenderFp' && l && !s.bannedFps.includes(l.fp)) s.bannedFps.push(l.fp);
        if (act === 'banRecipient') {
          const u = findUser(s, r.username);
          if (u) u.banned = true;
        }
        r.status = 'resolved';
        r.resolvedAt = now;
        await saveState(s);
        return ok({});
      }
      if (action === 'adminLogout') {
        delete s.adminSessions[sha('grief-admin:' + body.adminToken)];
        await saveState(s);
        return ok({});
      }
      return err('Unknown admin action');
    }

    // ---------------- logged-in owner ----------------
    const me = sessionUser(s, body.token);
    if (!me) return err('আবার login করো', 401);
    if (me.banned) return err('এই account-টা বন্ধ করা হয়েছে', 403);

    if (action === 'me') {
      const unread = me.username
        ? s.letters.filter((l) => l.to === me.username && !l.read && !l.archived).length : 0;
      return ok({ profile: myProfile(me), unread });
    }

    if (action === 'completeOnboarding') {
      if (!me.username) {
        if (!body.ageConfirmed) return err('Grief ব্যবহার করতে বয়স 16+ হতে হবে');
        const username = String(body.username || '').trim().toLowerCase();
        if (!USERNAME_RE.test(username) || RESERVED.has(username))
          return err('Username ঠিক নেই — 3–20 অক্ষর, English ছোট হাতের, শুরুতে letter');
        if (findUser(s, username)) return err('এই username আগেই নেওয়া হয়েছে');
        me.username = username;
      }
      const problem = applyProfileFields(me, body);
      if (problem) return err(problem);
      await saveState(s);
      return ok({ profile: myProfile(me) });
    }

    if (action === 'updateProfile') {
      const problem = applyProfileFields(me, body);
      if (problem) return err(problem);
      await saveState(s);
      return ok({ profile: myProfile(me) });
    }

    if (action === 'updateSettings') {
      if (body.paused !== undefined) me.paused = !!body.paused;
      if (body.privateMode !== undefined) me.privateMode = !!body.privateMode;
      if (body.prefs) me.prefs = { ...me.prefs, ...body.prefs };
      if (body.customBlocked !== undefined) {
        me.customBlocked = (Array.isArray(body.customBlocked) ? body.customBlocked : [])
          .map((w) => String(w).trim().slice(0, 40)).filter(Boolean).slice(0, 50);
      }
      await saveState(s);
      return ok({ profile: myProfile(me) });
    }

    if (action === 'changeUsername') {
      // Rotate link: old username is freed, letters move to the new one.
      const next = String(body.newUsername || '').trim().toLowerCase();
      if (!USERNAME_RE.test(next) || RESERVED.has(next))
        return err('Username ঠিক নেই — 3–20 অক্ষর, English ছোট হাতের, শুরুতে letter');
      if (findUser(s, next)) return err('এই username আগেই নেওয়া হয়েছে');
      if (me.pinHash) {
        if (me.pinHash !== hashPin(me.username, String(body.pin || '')))
          return err('Link বদলাতে বর্তমান PIN দাও', 401);
        me.pinHash = hashPin(next, String(body.pin));
      }
      const old = me.username;
      me.username = next;
      s.letters.forEach((l) => { if (l.to === old) l.to = next; });
      s.reports.forEach((r) => { if (r.username === old) r.username = next; });
      await saveState(s);
      return ok({ profile: myProfile(me) });
    }

    if (action === 'inbox') {
      const all = s.letters.filter((l) => l.to === me.username)
        .sort((a, b) => b.createdAt - a.createdAt);
      const dayStart = now - (now % 86400e3);
      const moodBreakdown = {};
      all.forEach((l) => { moodBreakdown[l.mood] = (moodBreakdown[l.mood] || 0) + 1; });
      const last7 = Array.from({ length: 7 }, (_, i) => {
        const start = dayStart - (6 - i) * 86400e3;
        return {
          date: new Date(start).toISOString().slice(0, 10),
          count: all.filter((l) => l.createdAt >= start && l.createdAt < start + 86400e3).length,
        };
      });
      // Optional server-side search/filter/sort (client also filters live).
      let list = all;
      const q = String(body.q || '').trim().toLowerCase();
      if (q) list = list.filter((l) => l.body.toLowerCase().includes(q)
        || (l.reply || '').toLowerCase().includes(q));
      if (body.mood && CATEGORIES.includes(body.mood))
        list = list.filter((l) => l.mood === body.mood);
      const filter = body.filter || 'all';
      if (filter === 'unread') list = list.filter((l) => !l.read && !l.archived);
      else if (filter === 'favourite') list = list.filter((l) => l.favourite);
      else if (filter === 'archived') list = list.filter((l) => l.archived);
      else if (filter === 'published') list = list.filter((l) => l.published);
      else list = list.filter((l) => !l.archived);
      if (body.sort === 'oldest') list = [...list].reverse();
      else if (body.sort === 'favouriteFirst')
        list = [...list].sort((a, b) => (b.favourite - a.favourite) || (b.createdAt - a.createdAt));
      return ok({
        username: me.username, displayName: me.displayName,
        profile: myProfile(me),
        letters: list.map(ownerLetter(me)),
        stats: {
          total: all.length,
          unread: all.filter((l) => !l.read && !l.archived).length,
          today: all.filter((l) => l.createdAt >= dayStart).length,
          week: all.filter((l) => l.createdAt >= now - 7 * 86400e3).length,
          favourites: all.filter((l) => l.favourite).length,
          published: all.filter((l) => l.published).length,
          reported: all.filter((l) => l.reported).length,
          moodBreakdown: Object.entries(moodBreakdown)
            .map(([mood, count]) => ({ mood, count }))
            .sort((a, b) => b.count - a.count),
          last7,
        },
      });
    }

    const myLetter = () =>
      s.letters.find((x) => x.id === body.id && x.to === me.username);

    if (action === 'openLetter') {
      const l = myLetter();
      if (!l) return err('চিঠিটা পাওয়া যাচ্ছে না', 404);
      l.read = true;
      await saveState(s);
      return ok({ letter: ownerLetter(me)(l) });
    }
    if (action === 'deleteLetter') {
      s.letters = s.letters.filter((x) => !(x.id === body.id && x.to === me.username));
      await saveState(s);
      return ok({});
    }
    if (action === 'replyLetter') {
      const l = myLetter();
      if (!l) return err('চিঠিটা পাওয়া যাচ্ছে না', 404);
      const reply = String(body.reply || '').trim().slice(0, 1000);
      if (findContactInfo(reply))
        return err('Reply-তে ফোন নম্বর, email, link বা handle দেওয়া যাবে না');
      if (toxicityScore(reply).level === 'reject')
        return err('এই ভাষায় reply দেওয়া যাবে না');
      l.reply = reply;
      l.replyAt = reply ? now : null;
      l.read = true;
      await saveState(s);
      return ok({ letter: ownerLetter(me)(l) });
    }
    if (action === 'publishLetter') {
      const l = myLetter();
      if (!l) return err('চিঠিটা পাওয়া যাচ্ছে না', 404);
      const publish = body.published !== false;
      if (publish && l.selfHarm)
        return err('এই চিঠিটা wall-এ দেওয়া যাবে না — এটা শুধু তোমার কাছেই থাকুক');
      l.published = publish;
      l.publishedAt = publish ? now : null;
      await saveState(s);
      return ok({ letter: ownerLetter(me)(l) });
    }
    if (action === 'favouriteLetter' || action === 'archiveLetter') {
      const l = myLetter();
      if (!l) return err('চিঠিটা পাওয়া যাচ্ছে না', 404);
      if (action === 'favouriteLetter') l.favourite = body.value !== undefined ? !!body.value : !l.favourite;
      else l.archived = body.value !== undefined ? !!body.value : !l.archived;
      await saveState(s);
      return ok({ letter: ownerLetter(me)(l) });
    }
    if (action === 'reportLetter') {
      const l = myLetter();
      if (!l) return err('চিঠিটা পাওয়া যাচ্ছে না', 404);
      l.reported = true;
      const dup = s.reports.some((r) => r.status === 'open' && r.letterId === l.id && r.type === 'letter');
      if (!dup) {
        s.reports.push({
          id: uid(), type: 'letter', letterId: l.id, username: me.username,
          reason: String(body.reason || 'owner report').slice(0, 200),
          fp, status: 'open', createdAt: now,
        });
      }
      await saveState(s);
      return ok({});
    }
    if (action === 'blockSender') {
      const l = myLetter();
      if (!l) return err('চিঠিটা পাওয়া যাচ্ছে না', 404);
      if (!me.blocked.includes(l.fp)) me.blocked.push(l.fp);
      s.letters = s.letters.filter((x) => !(x.to === me.username && x.fp === l.fp));
      await saveState(s);
      return ok({});
    }
    if (action === 'changePin') {
      const next = String(body.nextPin || '');
      if (!/^\d{4,8}$/.test(next)) return err('নতুন PIN হবে 4–8 সংখ্যার');
      if (!me.username) return err('আগে username বেছে নাও');
      if (me.pinHash && me.pinHash !== hashPin(me.username, String(body.pin || '')))
        return err('বর্তমান PIN ভুল', 401);
      me.pinHash = hashPin(me.username, next);
      await saveState(s);
      return ok({});
    }
    if (action === 'exportData') {
      return ok({
        export: {
          exportedAt: new Date(now).toISOString(),
          profile: myProfile(me),
          letters: s.letters.filter((l) => l.to === me.username).map(ownerLetter(me)),
        },
      });
    }
    if (action === 'deleteAccount') {
      if (me.pinHash && me.pinHash !== hashPin(me.username, String(body.pin || '')))
        return err('Account মুছতে বর্তমান PIN দাও', 401);
      if (body.confirm !== 'DELETE') return err('নিশ্চিত করতে DELETE লিখো');
      s.letters = s.letters.filter((l) => l.to !== me.username);
      s.reports = s.reports.filter((r) => r.username !== me.username);
      s.pushSubs = s.pushSubs.filter((x) => x.userId !== me.id);
      Object.keys(s.sessions).forEach((t) => {
        if (s.sessions[t].userId === me.id) delete s.sessions[t];
      });
      s.users = s.users.filter((u) => u.id !== me.id);
      await saveState(s);
      return ok({ deleted: true });
    }
    if (action === 'pushPublicKey') {
      const generated = ensureVapid(s);
      if (generated) await saveState(s);
      return ok({ publicKey: s.vapid.publicKey });
    }
    if (action === 'pushSubscribe') {
      const sub = body.subscription || {};
      if (!sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth)
        return err('Push subscription ঠিক নেই');
      ensureVapid(s);
      s.pushSubs = s.pushSubs.filter((x) => x.endpoint !== sub.endpoint);
      s.pushSubs.push({ userId: me.id, endpoint: sub.endpoint, keys: sub.keys, createdAt: now });
      await saveState(s);
      return ok({ subscribed: true, publicKey: s.vapid.publicKey });
    }
    if (action === 'pushUnsubscribe') {
      s.pushSubs = s.pushSubs.filter(
        (x) => !(x.userId === me.id && x.endpoint === body.endpoint),
      );
      await saveState(s);
      return ok({ subscribed: false });
    }
    if (action === 'logout') {
      delete s.sessions[sha('grief-token:' + body.token)];
      await saveState(s);
      return ok({});
    }

    return err('Unknown action');
  } catch (e) {
    return err(e.message || 'Server error', 500);
  }
}
