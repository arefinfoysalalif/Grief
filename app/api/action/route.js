import { NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  loadState, saveState, demoMode, uid, sha, fingerprint, hashPassword, verifyPassword,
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
  prompt: u.prompt, email: u.email || null,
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
    if (!validAvatar(body.avatar)) return 'That image is too large — please use a smaller one (max ~200KB)';
    user.avatar = body.avatar || null;
  }
  if (body.avatarColor !== undefined)
    user.avatarColor = String(body.avatarColor).slice(0, 16);
  if (body.theme !== undefined) {
    const t = THEMES.find((x) => x.id === body.theme);
    if (!t) return 'Invalid theme';
    if (t.premium && !user.premium) return 'This theme is Premium — coming soon';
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
        return ok({ available: false, reason: '3–20 characters, lowercase letters, starting with a letter' });
      return ok({ available: !findUser(s, username) });
    }


    if (action === 'signUp') {
      const name = String(body.name || '').trim().slice(0, 40);
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!body.ageConfirmed) return err('You must be 16 or older to use Grief');
      if (!name) return err('Please enter your name');
      if (!USERNAME_RE.test(username) || RESERVED.has(username))
        return err('Invalid username — 3–20 characters, lowercase, starting with a letter');
      if (findUser(s, username)) return err('That username is already taken');
      if (password.length < 6) return err('Password must be at least 6 characters');
      const user = userDefaults({
        id: uid(), username, displayName: name,
        passwordHash: hashPassword(password), createdAt: now, blocked: [],
      });
      s.users.push(user);
      const token = newSession(s, user.id);
      await saveState(s);
      return ok({ token, username, displayName: name, needsOnboarding: false });
    }

    if (action === 'signIn') {
      const identifier = String(body.identifier || '').trim().toLowerCase();
      const password = String(body.password || '');
      const fails = s.loginFails[fp] || { count: 0, until: 0 };
      if (fails.until > now) return err('Too many failed attempts — please wait a few minutes', 429);
      const user = findUser(s, identifier)
        || s.users.find((u) => (u.email || '').toLowerCase() === identifier);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        fails.count += 1;
        if (fails.count >= 5) { fails.until = now + 15 * 60e3; fails.count = 0; }
        s.loginFails[fp] = fails;
        await saveState(s);
        return err(user && user.googleSub && !user.passwordHash
          ? 'This account uses Google sign-in — continue with Google'
          : 'Incorrect username or password', 401);
      }
      if (user.banned) return err('This account has been suspended', 403);
      delete s.loginFails[fp];
      const token = newSession(s, user.id);
      await saveState(s);
      return ok({ token, username: user.username, displayName: user.displayName, needsOnboarding: !user.username });
    }

    if (action === 'googleLogin') {
      // Verify the Supabase access token server-side with the service
      // client; never trust client-supplied identity fields.
      const sb = serviceClient();
      if (!sb || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
        return err('Google sign-in is not configured yet — please check back soon', 503);
      const accessToken = String(body.accessToken || '');
      if (!accessToken) return err('Google session not found', 401);
      const { data, error } = await sb.auth.getUser(accessToken);
      if (error || !data || !data.user) return err('Could not verify Google sign-in — please try again', 401);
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
          googleSub: g.id, email, createdAt: now, blocked: [],
        });
        s.users.push(user);
      } else {
        user.googleSub = g.id;
        if (email) user.email = email;
      }
      if (user.banned) return err('This account has been suspended', 403);
      const token = newSession(s, user.id);
      await saveState(s);
      return ok({
        token, username: user.username, displayName: user.displayName,
        needsOnboarding: !user.username,
      });
    }

    if (action === 'publicProfile') {
      const user = findUser(s, body.username);
      if (!user || user.banned) return err('This link could not be found', 404);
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
      if (!user || user.banned) return err('This link could not be found', 404);
      // Captcha-lite: honeypot field must stay empty + minimum time on page.
      if (body.website) return err('Please try again', 400);
      const startedAt = Number(body.startedAt || 0);
      if (!startedAt || now - startedAt < 1500 || now - startedAt > 2 * 3600e3)
        return err('Take a moment to write, then send', 400);
      if (user.paused)
        return err(user.displayName + ' is not accepting letters right now — please come back later', 403);
      const text = String(body.body || '').trim();
      const mood = CATEGORIES.includes(body.mood) ? body.mood : 'Other';
      if (text.length < 2) return err('Please write something first');
      if (text.length > MAX_LEN) return err(`Letters can be at most ${MAX_LEN} characters`);
      if (s.bannedFps.includes(fp) || user.blocked.includes(fp))
        return err('Sorry, letters from you are not being accepted on this link right now', 403);
      const selfHarm = hasSelfHarmSignal(text);
      const tox = toxicityScore(text);
      if (tox.level === 'reject' && !selfHarm)
        return err('This letter cannot be sent with that language — please say it kindly');
      if (findContactInfo(text))
        return err('Letters cannot include phone or payment numbers, emails, links, or social handles — keep it anonymous');
      if (matchesCustomWords(text, user.customBlocked))
        return err('This letter cannot be sent — please try wording it differently');
      // Rate limits: per sender, per sender->recipient, per recipient.
      if (rateHit(s, fp, now, 5, 20) || rateHit(s, fp + '->' + user.username, now, 3, 10)
        || rateHit(s, 'recv:' + user.username, now, 30, 200)) {
        await saveState(s);
        return err('Slow down a little — please wait before sending another letter', 429);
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
            body: 'A new anonymous letter just landed in your envelope 💌',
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
      if (!reaction || !l) return err('Letter not found', 404);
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
        if (!l) return err('Letter not found', 404);
        username = l.to; letterId = l.id;
      } else if (!findUser(s, username)) {
        return err('Profile not found', 404);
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
      if (!code) return err('Admin is not configured yet (set the ADMIN_CODE env var)', 503);
      const key = 'admin:' + fp;
      const fails = s.loginFails[key] || { count: 0, until: 0 };
      if (fails.until > now) return err('Too many wrong codes — please try later', 429);
      if (String(body.code || '') !== code) {
        fails.count += 1;
        if (fails.count >= 5) { fails.until = now + 15 * 60e3; fails.count = 0; }
        s.loginFails[key] = fails;
        await saveState(s);
        return err('Incorrect admin code', 401);
      }
      delete s.loginFails[key];
      const token = crypto.randomBytes(24).toString('base64url');
      s.adminSessions[sha('grief-admin:' + token)] = { exp: now + 12 * 3600e3 };
      await saveState(s);
      return ok({ adminToken: token });
    }

    if (String(action || '').startsWith('admin')) {
      if (!isAdmin(s, body.adminToken)) return err('Admin sign-in required', 401);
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
        if (!u) return err('User not found', 404);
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
        if (!r) return err('Report not found', 404);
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
    if (!me) return err('Please sign in again', 401);
    if (me.banned) return err('This account has been suspended', 403);

    if (action === 'me') {
      const unread = me.username
        ? s.letters.filter((l) => l.to === me.username && !l.read && !l.archived).length : 0;
      return ok({ profile: myProfile(me), unread });
    }

    if (action === 'completeOnboarding') {
      if (!me.username) {
        if (!body.ageConfirmed) return err('You must be 16 or older to use Grief');
        const username = String(body.username || '').trim().toLowerCase();
        if (!USERNAME_RE.test(username) || RESERVED.has(username))
          return err('Invalid username — 3–20 characters, lowercase letters, starting with a letter');
        if (findUser(s, username)) return err('That username is already taken');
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
        return err('Invalid username — 3–20 characters, lowercase letters, starting with a letter');
      if (findUser(s, next)) return err('That username is already taken');
      const old = me.username;
      me.username = next;
      s.letters.forEach((l) => { if (l.to === old) l.to = next; });
      s.reports.forEach((r) => { if (r.username === old) r.username = next; });
      s.friendships.forEach((f) => { if (f.from === old) f.from = next; if (f.to === old) f.to = next; });
      s.messages.forEach((m) => { if (m.from === old) m.from = next; if (m.to === old) m.to = next; });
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
      if (!l) return err('Letter not found', 404);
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
      if (!l) return err('Letter not found', 404);
      const reply = String(body.reply || '').trim().slice(0, 1000);
      if (findContactInfo(reply))
        return err('Replies cannot include phone numbers, emails, links, or handles');
      if (toxicityScore(reply).level === 'reject')
        return err('This reply cannot be sent with that language');
      l.reply = reply;
      l.replyAt = reply ? now : null;
      l.read = true;
      await saveState(s);
      return ok({ letter: ownerLetter(me)(l) });
    }
    if (action === 'publishLetter') {
      const l = myLetter();
      if (!l) return err('Letter not found', 404);
      const publish = body.published !== false;
      if (publish && l.selfHarm)
        return err('This letter cannot go on the wall — it stays private with you');
      l.published = publish;
      l.publishedAt = publish ? now : null;
      await saveState(s);
      return ok({ letter: ownerLetter(me)(l) });
    }
    if (action === 'favouriteLetter' || action === 'archiveLetter') {
      const l = myLetter();
      if (!l) return err('Letter not found', 404);
      if (action === 'favouriteLetter') l.favourite = body.value !== undefined ? !!body.value : !l.favourite;
      else l.archived = body.value !== undefined ? !!body.value : !l.archived;
      await saveState(s);
      return ok({ letter: ownerLetter(me)(l) });
    }
    if (action === 'reportLetter') {
      const l = myLetter();
      if (!l) return err('Letter not found', 404);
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
      if (!l) return err('Letter not found', 404);
      if (!me.blocked.includes(l.fp)) me.blocked.push(l.fp);
      s.letters = s.letters.filter((x) => !(x.to === me.username && x.fp === l.fp));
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
      if (me.passwordHash && !verifyPassword(String(body.password || ''), me.passwordHash))
        return err('Enter your password to delete your account', 401);
      if (body.confirm !== 'DELETE') return err('Type DELETE to confirm');
      s.letters = s.letters.filter((l) => l.to !== me.username);
      s.reports = s.reports.filter((r) => r.username !== me.username);
      s.pushSubs = s.pushSubs.filter((x) => x.userId !== me.id);
      s.friendships = s.friendships.filter((f) => f.from !== me.username && f.to !== me.username);
      s.messages = s.messages.filter((m) => m.from !== me.username && m.to !== me.username);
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
        return err('Invalid push subscription');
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

    // ---------------- social: friends, chat, feed ----------------
    const publicUser = (u) => ({
      username: u.username, displayName: u.displayName, bio: u.bio,
      avatar: u.avatar, avatarColor: u.avatarColor, theme: u.theme, premium: u.premium,
    });
    const friendshipBetween = (a, b) => s.friendships.find((f) =>
      (f.from === a && f.to === b) || (f.from === b && f.to === a));

    if (action === 'discover') {
      const q = String(body.q || '').trim().toLowerCase();
      const users = s.users
        .filter((u) => u.username && !u.banned && u.username !== me.username)
        .filter((u) => !q || u.username.includes(q) || u.displayName.toLowerCase().includes(q))
        .sort((a, b) => b.createdAt - a.createdAt).slice(0, 50)
        .map((u) => {
          const f = friendshipBetween(me.username, u.username);
          return { ...publicUser(u), friendStatus: f ? f.status : null,
            friendFromMe: f ? f.from === me.username : false };
        });
      return ok({ users });
    }
    if (action === 'friends') {
      const mine = s.friendships.filter((f) => f.from === me.username || f.to === me.username);
      const enrich = (f) => {
        const other = findUser(s, f.from === me.username ? f.to : f.from);
        return other ? { id: f.id, status: f.status, fromMe: f.from === me.username,
          createdAt: f.createdAt, user: publicUser(other) } : null;
      };
      return ok({
        friends: mine.filter((f) => f.status === 'accepted').map(enrich).filter(Boolean),
        incoming: mine.filter((f) => f.status === 'pending' && f.to === me.username).map(enrich).filter(Boolean),
        outgoing: mine.filter((f) => f.status === 'pending' && f.from === me.username).map(enrich).filter(Boolean),
      });
    }
    if (action === 'sendFriendRequest') {
      const target = findUser(s, body.username);
      if (!target || target.banned || target.username === me.username)
        return err('User not found', 404);
      const existing = friendshipBetween(me.username, target.username);
      if (existing) {
        if (existing.status === 'accepted') return ok({ status: 'accepted' });
        if (existing.from === target.username) { // they asked first: accept
          existing.status = 'accepted'; await saveState(s);
          return ok({ status: 'accepted' });
        }
        return ok({ status: 'pending' });
      }
      s.friendships.push({ id: uid(), from: me.username, to: target.username, status: 'pending', createdAt: now });
      await saveState(s);
      return ok({ status: 'pending' });
    }
    if (action === 'respondFriendRequest') {
      const f = s.friendships.find((x) => x.id === body.id && x.to === me.username && x.status === 'pending');
      if (!f) return err('Request not found', 404);
      if (body.accept) f.status = 'accepted';
      else s.friendships = s.friendships.filter((x) => x.id !== f.id);
      await saveState(s);
      return ok({ status: body.accept ? 'accepted' : 'declined' });
    }
    if (action === 'removeFriend') {
      s.friendships = s.friendships.filter((f) => !(
        (f.from === me.username && f.to === body.username)
        || (f.from === body.username && f.to === me.username)));
      await saveState(s);
      return ok({});
    }
    if (action === 'conversations') {
      const byUser = {};
      s.messages
        .filter((m) => m.from === me.username || m.to === me.username)
        .sort((a, b) => b.createdAt - a.createdAt)
        .forEach((m) => {
          const other = m.from === me.username ? m.to : m.from;
          if (!byUser[other]) byUser[other] = { last: m, unread: 0 };
          if (m.to === me.username && !m.read) byUser[other].unread += 1;
        });
      // Friends without messages yet also appear, so chat can start.
      s.friendships.filter((f) => f.status === 'accepted'
        && (f.from === me.username || f.to === me.username))
        .forEach((f) => {
          const other = f.from === me.username ? f.to : f.from;
          if (!byUser[other]) byUser[other] = { last: null, unread: 0 };
        });
      const list = Object.entries(byUser).map(([username, v]) => {
        const u = findUser(s, username);
        return u ? { user: publicUser(u), unread: v.unread,
          lastMessage: v.last ? { body: v.last.body, createdAt: v.last.createdAt, fromMe: v.last.from === me.username } : null } : null;
      }).filter(Boolean)
        .sort((a, b) => ((b.lastMessage || {}).createdAt || 0) - ((a.lastMessage || {}).createdAt || 0));
      return ok({ conversations: list });
    }
    if (action === 'chatThread') {
      const other = findUser(s, body.username);
      if (!other) return err('User not found', 404);
      const msgs = s.messages
        .filter((m) => (m.from === me.username && m.to === other.username)
          || (m.from === other.username && m.to === me.username))
        .sort((a, b) => a.createdAt - b.createdAt).slice(-200);
      let changed = false;
      msgs.forEach((m) => { if (m.to === me.username && !m.read) { m.read = true; changed = true; } });
      if (changed) await saveState(s);
      const f = friendshipBetween(me.username, other.username);
      return ok({ user: publicUser(other), friendStatus: f ? f.status : null,
        messages: msgs.map((m) => ({ id: m.id, body: m.body, createdAt: m.createdAt, fromMe: m.from === me.username })) });
    }
    if (action === 'sendMessage') {
      const other = findUser(s, body.username);
      if (!other || other.banned || other.username === me.username) return err('User not found', 404);
      const text = String(body.body || '').trim().slice(0, 1000);
      if (!text) return err('Write a message first');
      if (findContactInfo(text)) return err('Messages cannot include phone numbers, emails, links, or handles');
      if (toxicityScore(text).level === 'reject') return err('This message cannot be sent with that language');
      if (rateHit(s, 'msg:' + fp, now, 60, 500)) { await saveState(s); return err('Slow down a little', 429); }
      const msg = { id: uid(), from: me.username, to: other.username, body: text, read: false, createdAt: now };
      s.messages.push(msg);
      await saveState(s);
      try {
        if (other.prefs.push !== false) {
          ensureVapid(s);
          await sendPushToUser(s, other.id, { body: me.displayName + ' sent you a message 💬', url: '/chat?to=' + me.username });
        }
      } catch {}
      return ok({ message: { id: msg.id, body: msg.body, createdAt: msg.createdAt, fromMe: true } });
    }
    if (action === 'feed') {
      const friendNames = new Set(s.friendships
        .filter((f) => f.status === 'accepted' && (f.from === me.username || f.to === me.username))
        .map((f) => (f.from === me.username ? f.to : f.from)));
      const items = [];
      s.letters.filter((l) => l.published && !l.selfHarm).forEach((l) => {
        const owner = findUser(s, l.to);
        if (!owner || owner.banned || owner.privateMode) return;
        items.push({ type: 'letter', id: l.id, createdAt: l.publishedAt || l.createdAt,
          fromFriend: friendNames.has(l.to), letter: wallLetter(s)(l) });
      });
      s.users.filter((u) => u.username && !u.banned && u.username !== me.username)
        .forEach((u) => items.push({ type: 'joined', id: 'join-' + u.id, createdAt: u.createdAt,
          fromFriend: friendNames.has(u.username), user: publicUser(u) }));
      items.sort((a, b) => (b.fromFriend - a.fromFriend) || (b.createdAt - a.createdAt));
      return ok({ items: items.slice(0, 60), dailyPrompt: dailyPrompt(now) });
    }
    if (action === 'changePassword') {
      const next = String(body.nextPassword || '');
      if (next.length < 6) return err('Password must be at least 6 characters');
      if (me.passwordHash && !verifyPassword(String(body.password || body.currentPassword || ''), me.passwordHash))
        return err('Current password is incorrect', 401);
      me.passwordHash = hashPassword(next);
      await saveState(s);
      return ok({});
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
