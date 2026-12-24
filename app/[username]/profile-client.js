'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send, ShieldCheck, Flag, Mail, Sparkles } from 'lucide-react';
import { api, CATEGORIES, timeAgo } from '../../lib/client';
import { TEMPLATES, PROMPTS, themeById } from '../../lib/themes';
import { TopBar, Footer, Avatar, SupportBox, AdsSlot } from '../ui';

export default function ProfileClient({ username }) {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [body, setBody] = useState('');
  const [mood, setMood] = useState('না-বলা কথা');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(null); // { selfHarm }
  const [promptIdx, setPromptIdx] = useState(0);
  const [reported, setReported] = useState(false);
  const startedAt = useRef(Date.now());
  const honeypot = useRef('');

  useEffect(() => {
    api('publicProfile', { username }).then(setProfile).catch(() => setNotFound(true));
  }, [username]);

  // Rotating prompt question.
  const prompts = profile
    ? [profile.prompt || PROMPTS[0], ...PROMPTS.filter((p) => p !== profile.prompt)]
    : PROMPTS;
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
    if (!confirm('এই profile-টা report করবে?')) return;
    try { await api('reportProfile', { username }); setReported(true); } catch {}
  }

  const theme = profile ? themeById(profile.theme) : null;

  return (
    <main className="wrap">
      <TopBar right={(
        <button className="ghost-btn" onClick={() => router.push('/')}>নিজের link বানাও</button>
      )} />

      {notFound ? (
        <div className="card fade-up" style={{ textAlign: 'center', marginTop: 40 }}>
          <div className="serif" style={{ fontSize: 26 }}>এই খামটা নেই</div>
          <p className="note" style={{ marginTop: 10 }}>link-টা ভুল হতে পারে, বা মানুষটা এখনো Grief-এ আসেনি।</p>
          <button className="gold-btn" style={{ marginTop: 20 }} onClick={() => router.push('/')}>আমার নিজের link বানাই</button>
        </div>
      ) : !profile ? (
        <div className="spinner" />
      ) : sent ? (
        <div className="fade-up" style={{ textAlign: 'center' }}>
          <div className="envelope">
            <div className="flap" />
            <div className="seal">G</div>
            <div className="to">sealed for <b>{profile.displayName}</b></div>
          </div>
          <div className="serif" style={{ fontSize: 30 }}>তোমার কথাটা পৌঁছে গেছে।</div>
          <p className="note" style={{ marginTop: 10 }}>
            নাম ছাড়াই। {profile.displayName} কখনো জানবে না এটা তুমি ছিলে।
          </p>
          {sent.selfHarm && <div style={{ textAlign: 'left' }}><SupportBox /></div>}
          <div className="rule">✦</div>
          <p className="note">এবার নিজের link বানাও — মানুষ তোমাকে নিয়ে কী ভাবে, জানতে চাও?</p>
          <button className="gold-btn" style={{ marginTop: 18 }} onClick={() => router.push('/')}>
            এবার নিজের link বানাও — free
          </button>
          <button className="ghost-btn" style={{ marginTop: 14 }}
            onClick={() => { setSent(null); setBody(''); setBusy(false); startedAt.current = Date.now(); }}>
            আরেকটা চিঠি লিখি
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
                <span className="badge"><Mail size={12} style={{ verticalAlign: -1 }} /> {profile.letterCount}টা চিঠি পেয়েছে</span>
              )}
              <span className="badge"><ShieldCheck size={12} style={{ verticalAlign: -1 }} /> সম্পূর্ণ anonymous</span>
            </div>
          </div>

          <div className="card" style={{ marginTop: 16, textAlign: 'center' }}>
            <div className="badge"><Sparkles size={12} style={{ verticalAlign: -1 }} /> আজকের প্রশ্ন</div>
            <p className="serif" style={{ fontSize: 19, marginTop: 10 }}>{profile.dailyPrompt}</p>
            <div className="rule">✦</div>
            <p style={{ fontSize: 17, lineHeight: 1.6, minHeight: 54 }}>
              {prompts[promptIdx % prompts.length]}
            </p>
          </div>

          {profile.paused ? (
            <div className="card" style={{ marginTop: 16, textAlign: 'center' }}>
              <div className="serif" style={{ fontSize: 22 }}>চিঠি নেওয়া এখন বন্ধ</div>
              <p className="note" style={{ marginTop: 8 }}>
                {profile.displayName} আপাতত inbox pause রেখেছে। পরে আবার এসো।
              </p>
              <button className="gold-btn" style={{ marginTop: 18 }} onClick={() => router.push('/')}>
                নিজের link বানাও
              </button>
            </div>
          ) : (
            <form onSubmit={send} style={{ marginTop: 8 }}>
              {/* Honeypot: humans never see/fill this. */}
              <input className="hp-field" tabIndex={-1} autoComplete="off"
                aria-hidden="true" placeholder="website"
                onChange={(e) => { honeypot.current = e.target.value; }} />
              <label>কী ধরনের কথা?</label>
              <div className="chips">
                {CATEGORIES.map((m) => (
                  <button type="button" key={m} className={'chip' + (mood === m ? ' on' : '')}
                    onClick={() => setMood(m)}>{m}</button>
                ))}
              </div>

              <label>শুরুটা ধরিয়ে দিই?</label>
              <div className="chips">
                {TEMPLATES.map((t) => (
                  <button type="button" key={t.label} className="chip"
                    onClick={() => { setBody(t.text); setMood(t.mood); }}>
                    {t.label}…
                  </button>
                ))}
              </div>

              <label>চিঠি</label>
              <textarea
                value={body} onChange={(e) => setBody(e.target.value.slice(0, 1000))}
                rows={7} required
                placeholder={'প্রিয় ' + profile.displayName + ',\nযে কথাটা মুখে বলতে পারিনি…'}
                style={{ lineHeight: 1.8, fontSize: 16.5 }}
              />
              <div style={{ textAlign: 'right', fontSize: 12.5, color: 'var(--dim)', marginTop: 6 }}>
                {body.length}/1000
              </div>

              {error && <div className="err">{error}</div>}
              <button className="gold-btn" style={{ marginTop: 16 }}
                disabled={busy || body.trim().length < 2}>
                <Send size={17} style={{ verticalAlign: -3 }} />{' '}
                {busy ? 'খামে ভরা হচ্ছে…' : 'খাম বন্ধ করে পাঠাও'}
              </button>
              <p className="note" style={{ textAlign: 'center', marginTop: 14, fontSize: 13 }}>
                খারাপ ভাষা, ফোন নম্বর, link বা handle দিলে চিঠি পৌঁছাবে না।
                কে পাঠালো, কেউ জানবে না — আমরাও না।
              </p>
            </form>
          )}

          <AdsSlot />

          {profile.published && profile.published.length > 0 && (
            <>
              <h2 className="serif section-title">{profile.displayName}-এর প্রকাশিত চিঠি</h2>
              {profile.published.map((l) => (
                <div key={l.id} className="card wall-card">
                  <span className="badge">{l.mood}</span>
                  <p style={{ marginTop: 12, lineHeight: 1.8 }}>{l.body}</p>
                  {l.reply && <div className="reply-box"><b>{profile.displayName}:</b> {l.reply}</div>}
                  <p className="note" style={{ marginTop: 10, fontSize: 12.5 }}>
                    {timeAgo(l.publishedAt)} · প্রেরক অজানা
                  </p>
                </div>
              ))}
            </>
          )}

          <div style={{ textAlign: 'center', marginTop: 22 }}>
            <button className="ghost-btn" onClick={report} disabled={reported}>
              <Flag size={14} style={{ verticalAlign: -2 }} />{' '}
              {reported ? 'Report করা হয়েছে' : 'এই profile report করো'}
            </button>
          </div>
        </div>
      )}

      <Footer />
    </main>
  );
}
