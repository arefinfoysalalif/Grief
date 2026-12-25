'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send, ShieldCheck, Flag, Mail, Sparkles, UserPlus, MessageCircle } from 'lucide-react';
import { api, CATEGORIES, timeAgo, getToken } from '../../lib/client';
import { TEMPLATES, PROMPTS, PROMPTS_BN, MOOD_LABELS, themeById } from '../../lib/themes';
import { useLang } from '../../lib/i18n';
import { TopBar, Footer, Avatar, SupportBox, AdsSlot } from '../ui';

export default function ProfileClient({ username }) {
  const router = useRouter();
  const { lang, t } = useLang();
  const moodLabel = (m) => (MOOD_LABELS[m] ? t(MOOD_LABELS[m].en, MOOD_LABELS[m].bn) : m);
  const [profile, setProfile] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [body, setBody] = useState('');
  const [mood, setMood] = useState('Unsaid words');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(null); // { selfHarm }
  const [promptIdx, setPromptIdx] = useState(0);
  const [reported, setReported] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [friendState, setFriendState] = useState(''); // '' | sending | sent
  const startedAt = useRef(Date.now());
  const honeypot = useRef('');

  useEffect(() => {
    api('publicProfile', { username }).then(setProfile).catch(() => setNotFound(true));
    const own = typeof window !== 'undefined' ? localStorage.getItem('grief-username') : null;
    setSignedIn(!!getToken() && own !== username);
  }, [username]);

  // Rotating prompt question.
  const promptObjs = PROMPTS.map((en, i) => ({ en, bn: PROMPTS_BN[i] || en }));
  const prompts = profile && profile.prompt
    ? [{ en: profile.prompt, bn: profile.prompt },
      ...promptObjs.filter((p) => p.en !== profile.prompt)]
    : promptObjs;
  const curPrompt = prompts[promptIdx % prompts.length];
  // dailyPrompt arrives as { en, bn } (older API sent a plain string).
  const daily = profile && profile.dailyPrompt;
  const dailyText = daily && typeof daily === 'object' ? t(daily.en, daily.bn) : daily;
  useEffect(() => {
    const t = setInterval(() => setPromptIdx((i) => i + 1), 6000);
    return () => clearInterval(t);
  }, []);

  async function send(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = await api('sendLetter', {
        username, body, mood,
        startedAt: startedAt.current, website: honeypot.current,
      });
      setSent(d);
    } catch (ex) { setError(ex.message); setBusy(false); }
  }

  async function report() {
    if (!confirm(t('Report this profile?', 'এই profile-টা report করবে?'))) return;
    try { await api('reportProfile', { username }); setReported(true); } catch {}
  }

  async function addFriend() {
    setFriendState('sending');
    try {
      await api('sendFriendRequest', { token: getToken(), username });
      setFriendState('sent');
    } catch (ex) { setFriendState(''); setError(ex.message); }
  }

  const theme = profile ? themeById(profile.theme) : null;

  return (
    <main className="wrap">
      <TopBar right={(
        <button className="ghost-btn" onClick={() => router.push('/')}>{t('Create your own link', 'নিজের link বানাও')}</button>
      )} />

      {notFound ? (
        <div className="card fade-up" style={{ textAlign: 'center', marginTop: 40 }}>
          <div className="serif" style={{ fontSize: 26 }}>{t('This envelope doesn’t exist', 'এই খামটা নেই')}</div>
          <p className="note" style={{ marginTop: 10 }}>{t('The link may be wrong, or this person hasn’t joined Grief yet.', 'link-টা ভুল হতে পারে, বা মানুষটা এখনো Grief-এ আসেনি।')}</p>
          <button className="gold-btn" style={{ marginTop: 20 }} onClick={() => router.push('/')}>{t('Create my own link', 'আমার নিজের link বানাই')}</button>
        </div>
      ) : !profile ? (
        <div className="spinner" />
      ) : sent ? (
        <div className="fade-up" style={{ textAlign: 'center' }}>
          <div className="envelope">
            <div className="flap" />
            <div className="seal">G</div>
            <div className="to">{t('sealed for', 'খামটা')} <b>{profile.displayName}</b>{t('', '-এর জন্য')}</div>
          </div>
          <div className="serif" style={{ fontSize: 30 }}>{t('Your words have arrived.', 'তোমার কথাটা পৌঁছে গেছে।')}</div>
          <p className="note" style={{ marginTop: 10 }}>
            {t('Without your name.', 'নাম ছাড়াই।')} {profile.displayName}{' '}
            {t('will never know it was you.', 'কখনো জানবে না এটা তুমি ছিলে।')}
          </p>
          {sent.selfHarm && <div style={{ textAlign: 'left' }}><SupportBox /></div>}
          <div className="rule">✦</div>
          <p className="note">{t('Now create your own link — want to know what people really think of you?', 'এবার নিজের link বানাও — মানুষ তোমাকে নিয়ে কী ভাবে, জানতে চাও?')}</p>
          <button className="gold-btn" style={{ marginTop: 18 }} onClick={() => router.push('/')}>
            {t('Create your own link — free', 'এবার নিজের link বানাও — free')}
          </button>
          <button className="ghost-btn" style={{ marginTop: 14 }}
            onClick={() => { setSent(null); setBody(''); setBusy(false); startedAt.current = Date.now(); }}>
            {t('Write another letter', 'আরেকটা চিঠি লিখি')}
          </button>
        </div>
      ) : (
        <div className="fade-up">
          <div className="cover" style={{ background: theme.css }}>
            <Avatar profile={profile} size={92} />
            <div className="serif" style={{ fontSize: 30, marginTop: 14 }}>
              {profile.displayName}
              {profile.premium && <> <span className="badge premium">Premium</span></>}
            </div>
            <div style={{ color: 'rgba(243,234,216,.65)', fontSize: 14 }}>@{profile.username}</div>
            {profile.bio && <p className="bio">{profile.bio}</p>}
            <div style={{ marginTop: 14, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              {profile.letterCount !== null && (
                <span className="badge"><Mail size={12} style={{ verticalAlign: -1 }} /> {profile.letterCount} {t(profile.letterCount === 1 ? 'letter received' : 'letters received', 'টা চিঠি পেয়েছে')}</span>
              )}
              <span className="badge"><ShieldCheck size={12} style={{ verticalAlign: -1 }} /> {t('Completely anonymous', 'সম্পূর্ণ anonymous')}</span>
            </div>
            {signedIn && (
              <div style={{ marginTop: 16, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="gold-btn" style={{ width: 'auto', padding: '10px 18px' }}
                  disabled={friendState !== ''} onClick={addFriend}>
                  <UserPlus size={15} style={{ verticalAlign: -2 }} />{' '}
                  {friendState === 'sent'
                    ? t('Friend request sent', 'Friend request পাঠানো হয়েছে')
                    : friendState === 'sending'
                      ? t('Sending…', 'পাঠানো হচ্ছে…')
                      : t('Add friend', 'বন্ধু যোগ করো')}
                </button>
                <button className="ghost-btn"
                  onClick={() => router.push('/chat?to=' + encodeURIComponent(username))}>
                  <MessageCircle size={15} style={{ verticalAlign: -2 }} />{' '}
                  {t('Message', 'Message করো')}
                </button>
              </div>
            )}
          </div>

          <div className="card" style={{ marginTop: 16, textAlign: 'center' }}>
            <div className="badge"><Sparkles size={12} style={{ verticalAlign: -1 }} /> {t('Today’s question', 'আজকের প্রশ্ন')}</div>
            <p className="serif" style={{ fontSize: 19, marginTop: 10 }}>{dailyText}</p>
            <div className="rule">✦</div>
            <p style={{ fontSize: 17, lineHeight: 1.6, minHeight: 54 }}>
              {t(curPrompt.en, curPrompt.bn)}
            </p>
          </div>

          {profile.paused ? (
            <div className="card" style={{ marginTop: 16, textAlign: 'center' }}>
              <div className="serif" style={{ fontSize: 22 }}>{t('Letters are paused right now', 'চিঠি নেওয়া এখন বন্ধ')}</div>
              <p className="note" style={{ marginTop: 8 }}>
                {profile.displayName} {t('has paused their inbox for now. Come back later.', 'আপাতত inbox pause রেখেছে। পরে আবার এসো।')}
              </p>
              <button className="gold-btn" style={{ marginTop: 18 }} onClick={() => router.push('/')}>
                {t('Create your own link', 'নিজের link বানাও')}
              </button>
            </div>
          ) : (
            <form onSubmit={send} style={{ marginTop: 8 }}>
              {/* Honeypot: humans never see/fill this. */}
              <input className="hp-field" tabIndex={-1} autoComplete="off"
                aria-hidden="true" placeholder="website"
                onChange={(e) => { honeypot.current = e.target.value; }} />
              <label>{t('What kind of words are these?', 'কী ধরনের কথা?')}</label>
              <div className="chips">
                {CATEGORIES.map((m) => (
                  <button type="button" key={m} className={'chip' + (mood === m ? ' on' : '')}
                    onClick={() => setMood(m)}>{moodLabel(m)}</button>
                ))}
              </div>

              <label>{t('Want help getting started?', 'শুরুটা ধরিয়ে দিই?')}</label>
              <div className="chips">
                {TEMPLATES.map((tpl) => (
                  <button type="button" key={tpl.label} className="chip"
                    onClick={() => { setBody(lang === 'bn' ? tpl.textBn : tpl.text); setMood(tpl.mood); }}>
                    {t(tpl.label, tpl.labelBn)}…
                  </button>
                ))}
              </div>

              <label>{t('Your letter', 'চিঠি')}</label>
              <textarea
                value={body} onChange={(e) => setBody(e.target.value.slice(0, 1000))}
                rows={7} required
                placeholder={t('Dear ', 'প্রিয় ') + profile.displayName + ',\n' + t('The words I could never say out loud…', 'যে কথাটা মুখে বলতে পারিনি…')}
                style={{ lineHeight: 1.8, fontSize: 16.5 }}
              />
              <div style={{ textAlign: 'right', fontSize: 12.5, color: 'var(--dim)', marginTop: 6 }}>
                {body.length}/1000
              </div>

              {error && <div className="err">{error}</div>}
              <button className="gold-btn" style={{ marginTop: 16 }}
                disabled={busy || body.trim().length < 2}>
                <Send size={17} style={{ verticalAlign: -3 }} />{' '}
                {busy ? t('Sealing the envelope…', 'খামে ভরা হচ্ছে…') : t('Seal the envelope and send', 'খাম বন্ধ করে পাঠাও')}
              </button>
              <p className="note" style={{ textAlign: 'center', marginTop: 14, fontSize: 13 }}>
                {t('Letters with abusive language, phone numbers, links or handles won’t be delivered.', 'খারাপ ভাষা, ফোন নম্বর, link বা handle দিলে চিঠি পৌঁছাবে না।')}{' '}
                {t('No one will know who sent it — not even us.', 'কে পাঠালো, কেউ জানবে না — আমরাও না।')}
              </p>
            </form>
          )}

          <AdsSlot />

          {profile.published && profile.published.length > 0 && (
            <>
              <h2 className="serif section-title">{t('Letters ' + profile.displayName + ' has shared', profile.displayName + '-এর প্রকাশিত চিঠি')}</h2>
              {profile.published.map((l) => (
                <div key={l.id} className="card wall-card">
                  <span className="badge">{moodLabel(l.mood)}</span>
                  <p style={{ marginTop: 12, lineHeight: 1.8 }}>{l.body}</p>
                  {l.reply && <div className="reply-box"><b>{profile.displayName}:</b> {l.reply}</div>}
                  <p className="note" style={{ marginTop: 10, fontSize: 12.5 }}>
                    {timeAgo(l.publishedAt)} · {t('Sender unknown', 'প্রেরক অজানা')}
                  </p>
                </div>
              ))}
            </>
          )}

          <div style={{ textAlign: 'center', marginTop: 22 }}>
            <button className="ghost-btn" onClick={report} disabled={reported}>
              <Flag size={14} style={{ verticalAlign: -2 }} />{' '}
              {reported ? t('Reported', 'Report করা হয়েছে') : t('Report this profile', 'এই profile report করো')}
            </button>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
