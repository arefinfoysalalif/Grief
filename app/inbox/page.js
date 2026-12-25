'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Copy, Check, Trash2, Flag, Ban, LogOut, ArrowLeft, Share2, Star,
  Archive, ArchiveRestore, Globe, EyeOff, Download, Search, Settings,
  TriangleAlert, Heart,
} from 'lucide-react';
import {
  api, timeAgo, setSession, clearSession, getToken,
  signInWithGoogle, googleConfigured, shareOrCopy, shareCardImage, downloadUrl,
  CATEGORIES,
} from '../../lib/client';
import { REACTIONS } from '../../lib/themes';
import { useLang } from '../../lib/i18n';
import { TopBar, Footer, SupportBox, AdsSlot, LangToggle } from '../ui';

const GoogleG = () => (
  <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
  </svg>
);

const FILTERS = [
  ['all', 'All', 'সব'], ['unread', 'Unread', 'না-খোলা'], ['favourite', 'Favourites', 'প্রিয়'],
  ['published', 'Published', 'প্রকাশিত'], ['archived', 'Archived', 'Archive'],
];

export default function Inbox() {
  const router = useRouter();
  const { lang, t } = useLang();
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(null);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reply, setReply] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [mood, setMood] = useState('');
  const [sort, setSort] = useState('newest');
  const [showStats, setShowStats] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const load = useCallback(async (tok) => {
    const d = await api('inbox', { token: tok });
    setData(d);
    return d;
  }, []);

  useEffect(() => {
    const tok = getToken();
    if (!tok) { setReady(true); return; }
    setToken(tok);
    load(tok).catch(() => { clearSession(); setToken(null); })
      .finally(() => setReady(true));
  }, [load]);

  async function signIn(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = await api('signIn', { identifier, password });
      setSession(d.token, d.username);
      setToken(d.token);
      await load(d.token);
      if (d.needsOnboarding) router.push('/onboarding');
    } catch (ex) { setError(ex.message); }
    setBusy(false);
  }

  async function act(action, payload = {}, { keepOpen = false } = {}) {
    try {
      const d = await api(action, { token, ...payload });
      if (keepOpen && d.letter) setOpen(d.letter);
      else if (!keepOpen) setOpen(null);
      await load(token);
      return d;
    } catch (ex) { setError(ex.message); return null; }
  }

  function readLetter(l) {
    setOpen(l); setReply(l.reply || ''); setOpened(false); setError('');
    setTimeout(() => setOpened(true), 450);
    if (!l.read) {
      api('openLetter', { token, id: l.id })
        .then((d) => { setOpen((cur) => (cur && cur.id === l.id ? d.letter : cur)); load(token); })
        .catch(() => {});
    }
  }

  async function logout() {
    try { await api('logout', { token }); } catch {}
    clearSession();
    setToken(null); setData(null); setOpen(null);
  }

  const myLink = data && typeof window !== 'undefined'
    ? window.location.origin + '/' + data.username : '';

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(myLink);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch {}
  }
  async function shareLink() {
    await shareOrCopy({
      title: 'Grief',
      text: t('Send me an anonymous letter 💌 ', 'আমাকে নাম ছাড়া চিঠি পাঠাও 💌 ') + myLink,
      url: myLink,
    });
    setNotice(t('Link shared/copied', 'Link share/copy হয়ে গেছে'));
  }

  const letters = useMemo(() => {
    if (!data) return [];
    let list = data.letters;
    const needle = q.trim().toLowerCase();
    if (needle) list = list.filter((l) => l.body.toLowerCase().includes(needle)
      || (l.reply || '').toLowerCase().includes(needle));
    if (mood) list = list.filter((l) => l.mood === mood);
    if (filter === 'unread') list = list.filter((l) => !l.read && !l.archived);
    else if (filter === 'favourite') list = list.filter((l) => l.favourite);
    else if (filter === 'archived') list = list.filter((l) => l.archived);
    else if (filter === 'published') list = list.filter((l) => l.published);
    else list = list.filter((l) => !l.archived);
    if (sort === 'oldest') list = [...list].reverse();
    else if (sort === 'favouriteFirst') {
      list = [...list].sort((a, b) => (b.favourite - a.favourite) || (b.createdAt - a.createdAt));
    }
    return list;
  }, [data, q, filter, mood, sort]);

  const stats = data && data.stats;
  const maxMood = stats && stats.moodBreakdown.length ? stats.moodBreakdown[0].count : 1;
  const maxDay = stats ? Math.max(1, ...stats.last7.map((d) => d.count)) : 1;

  return (
    <main className="wrap">
      <TopBar right={token && data ? (
        <>
          <LangToggle />
          <button className="ghost-btn" onClick={() => router.push('/settings')}>
            <Settings size={15} style={{ verticalAlign: -2 }} /> Settings
          </button>
          <button className="ghost-btn" onClick={logout}>
            <LogOut size={15} style={{ verticalAlign: -2 }} /> Logout
          </button>
        </>
      ) : (
        <>
          <LangToggle />
          <button className="ghost-btn" onClick={() => router.push('/')}>{t('Create your link', 'নিজের link বানাও')}</button>
        </>
      )} />

      {!ready ? <div className="spinner" /> : !token || !data ? (
        <div className="card fade-up" style={{ marginTop: 30 }}>
          <div className="serif" style={{ fontSize: 26 }}>{t('Your letter box', 'তোমার চিঠির বাক্স')}</div>
          <p className="note" style={{ marginTop: 8 }}>
            {t('Sign in to open your letters.', 'চিঠি খুলতে sign in করো।')}
          </p>
          <button className="google-btn" style={{ marginTop: 18 }}
            disabled={!googleConfigured()}
            onClick={async () => {
              try { await signInWithGoogle(); } catch (ex) { setError(ex.message); }
            }}>
            <GoogleG /> {t('Continue with Google', 'Google দিয়ে চালিয়ে যাও')}
          </button>
          {!googleConfigured() && (
            <p className="note" style={{ marginTop: 10, fontSize: 12.5, textAlign: 'center' }}>
              {t(
                'Google sign-in is being set up — please check back soon.',
                'Google sign-in শীঘ্রই আসছে — আপাতত username + password দিয়ে চালিয়ে যাও।',
              )}
            </p>
          )}
          <div className="divider">{t('or with password', 'অথবা password দিয়ে')}</div>
          <form onSubmit={signIn}>
            <label>{t('Username or email', 'Username অথবা email')}</label>
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)}
              placeholder={t('e.g. arefin', 'যেমন arefin')}
              autoCapitalize="none" autoCorrect="off" autoComplete="username" required />
            <label>{t('Password', 'Password')}</label>
            <input value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" type="password" autoComplete="current-password" required />
            {error && <div className="err">{error}</div>}
            <button className="gold-btn" style={{ marginTop: 20 }} disabled={busy}>
              {busy ? t('Opening…', 'খোলা হচ্ছে…') : t('Sign in', 'Sign in')}
            </button>
          </form>
          <p className="note" style={{ textAlign: 'center', marginTop: 16 }}>
            {t("Don't have a link yet? ", 'এখনো link নেই? ')}<a href="/">{t('Create your envelope', 'নিজের খাম বানাও')}</a>
          </p>
        </div>
      ) : open ? (
        <div className="fade-up">
          <button className="ghost-btn" onClick={() => setOpen(null)}>
            <ArrowLeft size={15} style={{ verticalAlign: -2 }} /> {t('All letters', 'সব চিঠি')}
          </button>
          <div className={'envelope' + (opened ? ' open' : '')}>
            <div className="flap" />
            <div className="seal">G</div>
            <div className="to">from <b>no one</b> · {open.mood}</div>
          </div>
          {opened && (
            <>
              {open.flagged && (
                <div className="card" style={{ marginBottom: 14, borderColor: '#5e2a30' }}>
                  <TriangleAlert size={16} style={{ verticalAlign: -3 }} />{' '}
                  {t(
                    'This letter may contain strong language — read it at your own pace. You can delete it or block the sender without reading it.',
                    'এই চিঠিটায় কড়া ভাষা থাকতে পারে — নিজের গতিতে পড়ো। চাইলে না পড়েই delete/block করতে পারো।',
                  )}
                </div>
              )}
              <div className="paper">{open.body}</div>
              <p className="note" style={{ textAlign: 'center', marginTop: 14 }}>
                {timeAgo(open.createdAt)} · {open.mood} · {t('sender unknown', 'প্রেরক অজানা')}
                {open.published ? t(' · published on the wall', ' · wall-এ প্রকাশিত') : ''}
              </p>
              {open.selfHarm && <SupportBox />}
              {open.published && (
                <p className="note" style={{ textAlign: 'center', marginTop: 12 }}>
                  {REACTIONS.map((r) => (
                    <span key={r.id} style={{ margin: '0 8px' }}>
                      <Heart size={13} style={{ verticalAlign: -2 }} /> {r.label}:{' '}
                      {(open.reactions || {})[r.id] || 0}
                    </span>
                  ))}
                </p>
              )}

              <div className="card" style={{ marginTop: 20 }}>
                <div className="serif" style={{ fontSize: 20 }}>{t('Your reply', 'তোমার reply')}</div>
                <p className="note" style={{ marginTop: 6, fontSize: 13.5 }}>
                  {t(
                    "The sender won't see your reply (they're anonymous) — if you publish to the wall, everyone will see the letter and reply together, still without the sender's name.",
                    'Reply প্রেরক দেখতে পাবে না (সে anonymous) — wall-এ publish করলে সবাই চিঠি + reply একসঙ্গে দেখবে, প্রেরকের নাম ছাড়াই।',
                  )}
                </p>
                <textarea rows={3} value={reply} maxLength={1000}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={t('Say something to your unknown friend…', 'অজানা বন্ধুকে কিছু বলো…')}
                  style={{ marginTop: 12, lineHeight: 1.7 }} />
                <div className="actions">
                  <button className="ghost-btn"
                    onClick={() => act('replyLetter', { id: open.id, reply }, { keepOpen: true })}>
                    {t('Save reply', 'Reply save করো')}
                  </button>
                  {open.selfHarm ? (
                    <span className="badge warn">{t("This letter can't go on the wall", 'এই চিঠি wall-এ দেওয়া যাবে না')}</span>
                  ) : open.published ? (
                    <button className="ghost-btn"
                      onClick={() => act('publishLetter', { id: open.id, published: false }, { keepOpen: true })}>
                      <EyeOff size={15} style={{ verticalAlign: -2 }} /> {t('Remove from wall', 'Wall থেকে নামাও')}
                    </button>
                  ) : (
                    <button className="ghost-btn"
                      onClick={async () => {
                        if (reply !== (open.reply || '')) {
                          await act('replyLetter', { id: open.id, reply }, { keepOpen: true });
                        }
                        act('publishLetter', { id: open.id, published: true }, { keepOpen: true });
                      }}>
                      <Globe size={15} style={{ verticalAlign: -2 }} /> {t('Publish to wall', 'Wall-এ publish করো')}
                    </button>
                  )}
                </div>
              </div>

              <div className="card" style={{ marginTop: 14 }}>
                <div className="serif" style={{ fontSize: 20 }}>Story card</div>
                <p className="note" style={{ marginTop: 6, fontSize: 13.5 }}>
                  {t(
                    'A beautiful image of the letter and your reply — share it to your story, with your link.',
                    'চিঠি + reply দিয়ে সুন্দর ছবি — story-তে দাও, তোমার link-সহ।',
                  )}
                </p>
                <div className="actions">
                  <button className="ghost-btn" onClick={async () => {
                    const r = await shareCardImage(open.id, myLink);
                    setNotice(r === 'copied' ? t('Card link copied', 'Card link copy হয়েছে') : t('Shared', 'Share করা হয়েছে'));
                  }}>
                    <Share2 size={15} style={{ verticalAlign: -2 }} /> {t('Share card', 'Card share করো')}
                  </button>
                  <button className="ghost-btn"
                    onClick={() => downloadUrl('/api/card/' + open.id, 'grief-letter.png')}>
                    <Download size={15} style={{ verticalAlign: -2 }} /> {t('Download card', 'Card download')}
                  </button>
                </div>
              </div>

              <div className="actions" style={{ justifyContent: 'center' }}>
                <button className="ghost-btn"
                  onClick={() => act('favouriteLetter', { id: open.id }, { keepOpen: true })}>
                  <Star size={15} style={{ verticalAlign: -2 }} fill={open.favourite ? 'currentColor' : 'none'} />{' '}
                  {open.favourite ? t('Remove from favourites', 'প্রিয় থেকে সরাও') : t('Add to favourites', 'প্রিয় করো')}
                </button>
                <button className="ghost-btn"
                  onClick={() => act('archiveLetter', { id: open.id })}>
                  {open.archived
                    ? <><ArchiveRestore size={15} style={{ verticalAlign: -2 }} /> {t('Restore from archive', 'Archive থেকে ফেরাও')}</>
                    : <><Archive size={15} style={{ verticalAlign: -2 }} /> Archive</>}
                </button>
                <button className="ghost-btn" onClick={() => act('reportLetter', { id: open.id }, { keepOpen: true })}>
                  <Flag size={15} style={{ verticalAlign: -2 }} />{' '}
                  {open.reported ? t('Reported', 'Report করা হয়েছে') : 'Report'}
                </button>
                <button className="ghost-btn danger" onClick={() => {
                  if (confirm(t(
                    "All letters from this sender will be deleted, and they won't be able to write to you again. Are you sure?",
                    'এই প্রেরকের সব চিঠি মুছে যাবে, আর সে আর চিঠি পাঠাতে পারবে না। নিশ্চিত?',
                  )))
                    act('blockSender', { id: open.id });
                }}>
                  <Ban size={15} style={{ verticalAlign: -2 }} /> {t('Block sender', 'প্রেরককে block')}
                </button>
                <button className="ghost-btn danger" onClick={() => {
                  if (confirm(t('Delete this letter?', 'চিঠিটা মুছে ফেলবে?'))) act('deleteLetter', { id: open.id });
                }}>
                  <Trash2 size={15} style={{ verticalAlign: -2 }} /> {t('Delete', 'মুছো')}
                </button>
              </div>
              {notice && <p className="note" style={{ textAlign: 'center', marginTop: 12 }}>{notice}</p>}
            </>
          )}
          {error && <div className="err">{error}</div>}
        </div>
      ) : (
        <div className="fade-up">
          {data.demo && <div className="demo-badge">{t("Demo mode — data isn't permanent yet", 'Demo mode — data এখনো permanent না')}</div>}
          <div className="serif" style={{ fontSize: 30 }}>
            {t(data.displayName + "'s letters", data.displayName + '-এর চিঠি')}{' '}
            {stats.unread > 0 && <span className="unread-badge">{stats.unread}</span>}
          </div>
          {data.profile.paused && (
            <p className="note" style={{ marginTop: 8 }}>
              ⏸ {t("Your inbox is paused — new letters can't arrive.", 'Inbox pause করা আছে — নতুন চিঠি আসছে না।')}{' '}
              <a href="/settings">{t('Turn it back on in Settings', 'Settings থেকে চালু করো')}</a>
            </p>
          )}
          <div className="linkbox">
            <span>{myLink}</span>
            <button className="ghost-btn" onClick={copyLink}>
              {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copied' : 'Copy'}
            </button>
            <button className="ghost-btn" onClick={shareLink}><Share2 size={15} /> Share</button>
            <button className="ghost-btn" onClick={() => setShowQr(!showQr)}>QR</button>
          </div>
          {showQr && (
            <div className="card" style={{ marginTop: 12, textAlign: 'center' }}>
              <img className="qr-img" src={'/api/qr/' + data.username} alt="Profile QR code" />
              <p className="note" style={{ marginTop: 10 }}>
                {t('Scanning this opens your link.', 'Scan করলেই তোমার link খুলবে।')}
              </p>
              <button className="ghost-btn" style={{ marginTop: 10 }}
                onClick={() => downloadUrl('/api/qr/' + data.username, 'grief-qr.png')}>
                <Download size={15} style={{ verticalAlign: -2 }} /> {t('Download QR', 'QR download')}
              </button>
            </div>
          )}
          <p className="note" style={{ marginTop: 10, fontSize: 13.5 }}>
            {t('Put this link in your story or bio — and the letters will come.', 'এই link-টা story / bio-তে দাও — চিঠি আসতে থাকবে।')}
          </p>

          <div className="stats">
            <div className="stat"><div className="v">{stats.today}</div><div className="k">{t('Today', 'আজ')}</div></div>
            <div className="stat"><div className="v">{stats.week}</div><div className="k">{t('This week', 'এই সপ্তাহে')}</div></div>
            <div className="stat"><div className="v">{stats.total}</div><div className="k">{t('Total letters', 'মোট চিঠি')}</div></div>
          </div>
          <button className="ghost-btn" style={{ width: '100%', padding: 12 }}
            onClick={() => setShowStats(!showStats)}>
            {showStats ? t('Hide stats', 'Stats লুকাও') : t('Show stats — moods and the last 7 days', 'Stats দেখো — mood ও শেষ ৭ দিন')}
          </button>
          {showStats && (
            <div className="card" style={{ marginTop: 12 }}>
              <div className="serif" style={{ fontSize: 19 }}>{t('Which moods do you get most?', 'কোন mood-এর চিঠি বেশি?')}</div>
              <div style={{ marginTop: 12 }}>
                {stats.moodBreakdown.length === 0 && <p className="note">{t('No letters yet.', 'এখনো চিঠি নেই।')}</p>}
                {stats.moodBreakdown.map((m) => (
                  <div className="bar-row" key={m.mood}>
                    <span className="bl">{m.mood}</span>
                    <span className="bar-track">
                      <span className="bar-fill" style={{ display: 'block', width: (m.count / maxMood * 100) + '%' }} />
                    </span>
                    <b>{m.count}</b>
                  </div>
                ))}
              </div>
              <div className="serif" style={{ fontSize: 19, marginTop: 22 }}>{t('Last 7 days', 'শেষ ৭ দিন')}</div>
              <div className="mini-chart">
                {stats.last7.map((d) => (
                  <div className="col" key={d.date}>
                    <span style={{ fontSize: 12, color: 'var(--gold2)' }}>{d.count || ''}</span>
                    <div className="colbar" style={{ height: Math.max(4, d.count / maxDay * 56) }} />
                    <span className="collab">
                      {new Date(d.date + 'T00:00:00').toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { weekday: 'short' })}
                    </span>
                  </div>
                ))}
              </div>
              <p className="note" style={{ marginTop: 14, fontSize: 13 }}>
                {t('Unread', 'না-খোলা')} {stats.unread} · {t('Favourites', 'প্রিয়')} {stats.favourites} ·
                {t('Published', 'প্রকাশিত')} {stats.published} · {t('Reported', 'report করা')} {stats.reported}
              </p>
            </div>
          )}

          <AdsSlot />

          <div style={{ position: 'relative', marginTop: 22 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: 15, color: 'var(--dim)' }} />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={t('Search your letters…', 'চিঠির মধ্যে খুঁজো…')} style={{ paddingLeft: 40 }} />
          </div>
          <div className="chips">
            {FILTERS.map(([id, en, bn]) => (
              <button key={id} className={'chip' + (filter === id ? ' on' : '')}
                onClick={() => setFilter(id)}>
                {t(en, bn)}{id === 'unread' && stats.unread ? ` (${stats.unread})` : ''}
              </button>
            ))}
          </div>
          <div className="grid2" style={{ marginTop: 12 }}>
            <select value={mood} onChange={(e) => setMood(e.target.value)} aria-label="Mood filter">
              <option value="">{t('All moods', 'সব mood')}</option>
              {CATEGORIES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              <option value="newest">{t('Newest first', 'নতুন আগে')}</option>
              <option value="oldest">{t('Oldest first', 'পুরনো আগে')}</option>
              <option value="favouriteFirst">{t('Favourites first', 'প্রিয় আগে')}</option>
            </select>
          </div>

          <div style={{ marginTop: 18 }}>
            {letters.length === 0 ? (
              <div className="card" style={{ textAlign: 'center' }}>
                <div className="envelope" style={{ margin: '6px auto 18px' }}>
                  <div className="flap" /><div className="seal">G</div>
                  <div className="to">waiting for <b>the first letter</b></div>
                </div>
                <p className="note">
                  {data.letters.length === 0
                    ? t('No letters have arrived yet. Share your link and the envelopes will start coming.', 'এখনো কোনো চিঠি আসেনি। link-টা share করলেই খাম আসা শুরু হবে।')
                    : t('No letters match this filter.', 'এই filter-এ কোনো চিঠি নেই।')}
                </p>
                {data.letters.length === 0 && (
                  <button className="gold-btn" style={{ marginTop: 18 }} onClick={shareLink}>
                    {t('Share your link', 'link share করো')}
                  </button>
                )}
              </div>
            ) : letters.map((l) => (
              <button key={l.id} className={'letter-row' + (l.read ? ' read' : '')}
                onClick={() => readLetter(l)}>
                <span className="mini-seal">G</span>
                <span className="preview">
                  <span className="t">
                    {l.favourite && <Star size={13} fill="currentColor" style={{ verticalAlign: -1, color: 'var(--gold)' }} />}{' '}
                    {l.read ? l.body : t('A sealed envelope — open it', 'সিল করা খাম — খুলে দেখো')}
                  </span>
                  <span className="m" style={{ display: 'block' }}>
                    {l.mood} · {timeAgo(l.createdAt)}
                    {l.flagged ? t(' · ⚠ may contain strong language', ' · ⚠ কড়া ভাষা থাকতে পারে') : ''}
                    {l.published ? t(' · published', ' · প্রকাশিত') : ''}
                    {l.reply ? t(' · replied', ' · reply দেওয়া') : ''}
                    {l.reported ? ' · reported' : ''}
                  </span>
                </span>
                {!l.read && <span className="unread-dot" />}
              </button>
            ))}
          </div>
          {notice && <p className="note" style={{ textAlign: 'center' }}>{notice}</p>}
          {error && <div className="err">{error}</div>}
        </div>
      )}

      <Footer />
    </main>
  );
}
