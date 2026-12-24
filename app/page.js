'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Mail, Link2, Lock, Send, ShieldCheck, Sparkles, Crown, Heart,
} from 'lucide-react';
import { api, setSession, signInWithGoogle, googleConfigured, timeAgo } from '../lib/client';
import { TRUST_PROMISE, TRUST_PROMISE_EN, dailyPrompt } from '../lib/themes';
import { TopBar, Footer, AdsSlot } from './ui';

const GoogleG = () => (
  <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
  </svg>
);

export default function Landing() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [pin, setPin] = useState('');
  const [ageOk, setAgeOk] = useState(false);
  const [avail, setAvail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [wall, setWall] = useState([]);

  useEffect(() => {
    setHasToken(!!localStorage.getItem('grief-token'));
    api('wall', {}).then((d) => { setWall(d.letters.slice(0, 3)); setDemo(!!d.demo); }).catch(() => {});
  }, []);

  useEffect(() => {
    const u = username.trim().toLowerCase();
    if (u.length < 3) { setAvail(null); return; }
    const t = setTimeout(() => {
      api('checkUsername', { username: u })
        .then((d) => { setAvail(d); setDemo(!!d.demo); })
        .catch(() => setAvail(null));
    }, 350);
    return () => clearTimeout(t);
  }, [username]);

  async function create(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = await api('createAccount', { username, pin, displayName, ageConfirmed: ageOk });
      setSession(d.token, d.username);
      router.push('/onboarding');
    } catch (ex) { setError(ex.message); setBusy(false); }
  }

  async function google() {
    setError('');
    try { await signInWithGoogle(); } catch (ex) { setError(ex.message); }
  }

  return (
    <main className="wrap">
      <TopBar right={(
        <button className="ghost-btn" onClick={() => router.push('/inbox')}>
          {hasToken ? 'আমার চিঠি' : 'Login'}
        </button>
      )} />

      <section className="hero fade-up">
        {demo && <div className="demo-badge">Demo mode — data এখনো permanent না</div>}
        <h1 className="serif">Say it<br /><em>without</em> your name.</h1>
        <div className="tag">নাম ছাড়া মনের কথা</div>
        <p className="sub">
          নিজের link বানাও, story-তে share করো। বন্ধুরা নাম ছাড়া চিঠি পাঠাবে —
          না-বলা কথা, ক্ষমা চাই, ধন্যবাদ, তোমাকে মনে পড়ে — যেটা মুখে বলা যায়নি।
        </p>
        <p className="note" style={{ marginTop: 16, color: 'var(--gold2)' }}>
          🔒 {TRUST_PROMISE}<br />
          <span style={{ fontSize: 13 }}>{TRUST_PROMISE_EN}</span>
        </p>
      </section>

      <div className="envelope" aria-hidden="true">
        <div className="flap" />
        <div className="seal">G</div>
        <div className="to">for <b>you</b>, from no one</div>
      </div>

      <div className="card" style={{ textAlign: 'center' }}>
        <div className="badge"><Sparkles size={12} style={{ verticalAlign: -1 }} /> আজকের প্রশ্ন</div>
        <div className="serif" style={{ fontSize: 21, marginTop: 12, lineHeight: 1.5 }}>
          {dailyPrompt()}
        </div>
        <p className="note" style={{ marginTop: 8, fontSize: 13.5 }}>
          প্রতিদিন নতুন প্রশ্ন — কারো link-এ গিয়ে উত্তরটা চিঠিতে পাঠাও।
        </p>
      </div>

      <h2 className="serif section-title">কীভাবে কাজ করে</h2>
      <div className="steps" style={{ marginTop: 0 }}>
        <div className="step"><div className="n">I</div><p><Link2 size={15} /> নিজের link বানাও</p></div>
        <div className="step"><div className="n">II</div><p><Send size={15} /> story/bio-তে share করো</p></div>
        <div className="step"><div className="n">III</div><p><Mail size={15} /> খাম খুলে চিঠি পড়ো, reply দাও</p></div>
      </div>

      <form className="card" onSubmit={create}>
        <div className="serif" style={{ fontSize: 24 }}>তোমার খাম বানাও</div>
        <button type="button" className="google-btn" style={{ marginTop: 18 }}
          onClick={google} disabled={!googleConfigured()}>
          <GoogleG /> Google দিয়ে চালিয়ে যাও
        </button>
        {!googleConfigured() && (
          <p className="note" style={{ marginTop: 8, fontSize: 12.5, textAlign: 'center' }}>
            Google sign-in শীঘ্রই — আপাতত username + PIN দিয়ে বানাও।
          </p>
        )}
        <div className="divider">অথবা username + PIN</div>
        <label>Username — এটাই তোমার link হবে</label>
        <input
          value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())}
          placeholder="যেমন arefin" autoCapitalize="none" autoCorrect="off" required
        />
        {username.trim().length >= 3 && avail && (
          <div style={{ fontSize: 13.5, marginTop: 7, color: avail.available ? '#9fd8a8' : '#ff9d9d' }}>
            {avail.available
              ? `✓ grief/${username.trim()} — এই link-টা তোমার হতে পারে`
              : avail.reason || 'এই username আগেই নেওয়া'}
          </div>
        )}
        <label>নাম (link-এ দেখাবে, optional)</label>
        <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="যেমন Arefin" />
        <label><Lock size={13} /> গোপন PIN (4–8 সংখ্যা) — চিঠি পড়তে লাগবে</label>
        <input
          value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
          placeholder="••••" inputMode="numeric" type="password" required
        />
        <div className="check-row">
          <input type="checkbox" id="age" checked={ageOk} onChange={(e) => setAgeOk(e.target.checked)} />
          <label htmlFor="age" style={{ margin: 0, fontSize: 14 }}>
            আমার বয়স 16 বছর বা তার বেশি, আর আমি <a href="/terms">Terms</a> ও{' '}
            <a href="/privacy">Privacy Policy</a> মেনে নিচ্ছি।
          </label>
        </div>
        <p className="note" style={{ marginTop: 10, fontSize: 13 }}>
          PIN ভুলে গেলে চিঠি আর খোলা যাবে না — মনে রাখার মতো PIN দাও, কাউকে দিও না।
        </p>
        {error && <div className="err">{error}</div>}
        <button className="gold-btn" style={{ marginTop: 18 }}
          disabled={busy || !ageOk || (avail && !avail.available)}>
          {busy ? 'খাম বানানো হচ্ছে…' : 'আমার link বানাও'}
        </button>
      </form>

      <AdsSlot />

      {wall.length > 0 && (
        <>
          <h2 className="serif section-title">আজকের চিঠি <span className="badge">wall</span></h2>
          {wall.map((l) => (
            <div key={l.id} className="card wall-card">
              <span className="badge">{l.mood}</span>
              <p style={{ marginTop: 12, lineHeight: 1.8 }}>{l.body}</p>
              {l.reply && <div className="reply-box"><b>{l.owner?.displayName}:</b> {l.reply}</div>}
              <p className="note" style={{ marginTop: 10, fontSize: 12.5 }}>
                {timeAgo(l.publishedAt)} · প্রেরক অজানা
              </p>
            </div>
          ))}
          <button className="ghost-btn" style={{ width: '100%', padding: 13 }}
            onClick={() => router.push('/wall')}>
            পুরো wall দেখো →
          </button>
        </>
      )}

      <h2 className="serif section-title"><ShieldCheck size={22} style={{ verticalAlign: -3 }} /> নিরাপত্তা</h2>
      <div className="card">
        <ul className="prose" style={{ paddingLeft: 18 }}>
          <li>প্রেরকের নাম, নম্বর, ছবি — কিছুই store হয় না। শুধু hashed fingerprint, block/rate-limit-এর জন্য।</li>
          <li>কে পাঠিয়েছে তার কোনো hint নেই, টাকা দিয়েও জানা যাবে না। Safety কখনো paid না।</li>
          <li>খারাপ ভাষা, ফোন/bKash নম্বর, link, handle — filter-এ আটকে যায়।</li>
          <li>Report, block, নিজের blocked words, pause inbox — সব তোমার হাতে।</li>
          <li>মন খারাপের চিঠিতে সহায়তার নম্বর দেখানো হয় (Kaan Pete Roi 09612-119911)।</li>
        </ul>
      </div>

      <h2 className="serif section-title"><Crown size={22} style={{ verticalAlign: -3 }} /> Premium — শীঘ্রই</h2>
      <div className="grid2">
        <div className="card">
          <div className="serif" style={{ fontSize: 20 }}>Cosmetic pack</div>
          <p className="note" style={{ marginTop: 8 }}>
            Royal Gold Foil, Aurora Ink-এর মতো posh theme + badge।
          </p>
          <div style={{ marginTop: 12 }}><span className="badge premium">৳49–99 · শীঘ্রই</span></div>
        </div>
        <div className="card">
          <div className="serif" style={{ fontSize: 20 }}>Grief Plus</div>
          <p className="note" style={{ marginTop: 8 }}>
            সব premium theme, বিশেষ seal, profile সাজানো — শুধু সাজ, safety না।
          </p>
          <div style={{ marginTop: 12 }}><span className="badge premium">৳99–149/মাস · শীঘ্রই</span></div>
        </div>
      </div>
      <p className="note" style={{ marginTop: 12, fontSize: 13 }}>
        <Heart size={13} style={{ verticalAlign: -2 }} /> প্রেরকের পরিচয় বা safety-র জন্য
        কখনো টাকা নেওয়া হবে না — এটা আমাদের প্রতিশ্রুতি।
      </p>

      <h2 className="serif section-title">সাধারণ প্রশ্ন</h2>
      <div className="faq">
        <details>
          <summary>কে চিঠি পাঠিয়েছে, জানা যাবে?</summary>
          <p>না। আমরা প্রেরকের পরিচয় store-ই করি না, তাই বিক্রি বা hint দেওয়ার কিছু নেই। {TRUST_PROMISE_EN}</p>
        </details>
        <details>
          <summary>চিঠি কি সত্যিই anonymous?</summary>
          <p>হ্যাঁ। নাম, নম্বর, account ছাড়াই চিঠি পাঠানো যায়। শুধু একটা hashed fingerprint থাকে rate-limit আর block-এর জন্য — সেটা দিয়ে কাউকে চেনা যায় না।</p>
        </details>
        <details>
          <summary>খারাপ চিঠি এলে কী করব?</summary>
          <p>Report করো, প্রেরককে block করো, নিজের blocked words যোগ করো, বা inbox pause করে দাও। Filter আগেই বেশিরভাগ খারাপ ভাষা আটকে দেয়।</p>
        </details>
        <details>
          <summary>Wall-এ আমার চিঠি যাবে?</summary>
          <p>শুধু তুমি নিজে publish করলেই। Default-এ সব চিঠি private।</p>
        </details>
        <details>
          <summary>বয়স কত লাগবে?</summary>
          <p>Grief 16+ দের জন্য।</p>
        </details>
      </div>

      <Footer />
    </main>
  );
}
