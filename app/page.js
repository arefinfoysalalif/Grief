'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Mail, Link2, Send, ShieldCheck, Sparkles, Crown, Heart,
} from 'lucide-react';
import { api, setSession, signInWithGoogle, googleConfigured, timeAgo } from '../lib/client';
import { TRUST_PROMISE, TRUST_PROMISE_EN, dailyPrompt } from '../lib/themes';
import { useLang } from '../lib/i18n';
import { TopBar, Footer, AdsSlot, LangToggle } from './ui';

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
  const { lang, t } = useLang();
  const [mode, setMode] = useState('signup'); // 'signup' | 'signin'
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [identifier, setIdentifier] = useState('');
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
    if (mode !== 'signup') return;
    const u = username.trim().toLowerCase();
    if (u.length < 3) { setAvail(null); return; }
    const timer = setTimeout(() => {
      api('checkUsername', { username: u })
        .then((d) => { setAvail(d); setDemo(!!d.demo); })
        .catch(() => setAvail(null));
    }, 350);
    return () => clearTimeout(timer);
  }, [username, mode]);

  function finish(d) {
    setSession(d.token, d.username);
    router.push(d.needsOnboarding ? '/onboarding' : '/inbox');
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = mode === 'signup'
        ? await api('signUp', { name, username, password, ageConfirmed: ageOk })
        : await api('signIn', { identifier, password });
      finish(d);
    } catch (ex) { setError(ex.message); setBusy(false); }
  }

  async function google() {
    setBusy(true); setError('');
    try { await signInWithGoogle(); } catch (ex) { setError(ex.message); setBusy(false); }
  }

  return (
    <main className="wrap">
      <TopBar right={(
        <>
          <LangToggle />
          <button className="ghost-btn" onClick={() => router.push('/inbox')}>
            {hasToken ? t('My letters', 'আমার চিঠি') : t('Sign in', 'Sign in')}
          </button>
        </>
      )} />

      <section className="hero fade-up">
        {demo && <div className="demo-badge">{t("Demo mode — data isn't permanent yet", 'Demo mode — data এখনো permanent না')}</div>}
        <h1 className="serif">Say it<br /><em>without</em> your name.</h1>
        <div className="tag">{t('Say it without your name.', 'নাম ছাড়া মনের কথা')}</div>
        <p className="sub">
          {t(
            'Create your link and share it in your story or bio. Friends will send you anonymous letters — the unsaid words, the apology, the thank-you, the "I miss you" that could never be said out loud.',
            'নিজের link বানাও, story-তে share করো। বন্ধুরা নাম ছাড়া চিঠি পাঠাবে — না-বলা কথা, ক্ষমা চাই, ধন্যবাদ, তোমাকে মনে পড়ে — যেটা মুখে বলা যায়নি।',
          )}
        </p>
        <p className="note" style={{ marginTop: 16, color: 'var(--gold2)' }}>
          🔒 {t(TRUST_PROMISE_EN, TRUST_PROMISE)}
        </p>
      </section>

      <div className="envelope" aria-hidden="true">
        <div className="flap" />
        <div className="seal">G</div>
        <div className="to">for <b>you</b>, from no one</div>
      </div>

      <div className="card" style={{ textAlign: 'center' }}>
        <div className="badge"><Sparkles size={12} style={{ verticalAlign: -1 }} /> {t("Today's prompt", 'আজকের প্রশ্ন')}</div>
        <div className="serif" style={{ fontSize: 21, marginTop: 12, lineHeight: 1.5 }}>
          {dailyPrompt()[lang] || dailyPrompt().en}
        </div>
        <p className="note" style={{ marginTop: 8, fontSize: 13.5 }}>
          {t(
            "A new prompt every day — visit someone's link and send your answer as a letter.",
            'প্রতিদিন নতুন প্রশ্ন — কারো link-এ গিয়ে উত্তরটা চিঠিতে পাঠাও।',
          )}
        </p>
      </div>

      <h2 className="serif section-title">{t('How it works', 'কীভাবে কাজ করে')}</h2>
      <div className="steps" style={{ marginTop: 0 }}>
        <div className="step"><div className="n">I</div><p><Link2 size={15} /> {t('Create your link', 'নিজের link বানাও')}</p></div>
        <div className="step"><div className="n">II</div><p><Send size={15} /> {t('Share it in your story or bio', 'story/bio-তে share করো')}</p></div>
        <div className="step"><div className="n">III</div><p><Mail size={15} /> {t('Open the envelope, read, and reply', 'খাম খুলে চিঠি পড়ো, reply দাও')}</p></div>
      </div>

      <div className="card">
        <div className="serif" style={{ fontSize: 24 }}>
          {mode === 'signup'
            ? t('Create your envelope', 'তোমার খাম বানাও')
            : t('Welcome back', 'আবার স্বাগতম')}
        </div>

        {hasToken ? (
          <button type="button" className="gold-btn" style={{ marginTop: 18 }}
            onClick={() => router.push('/inbox')}>
            {t('Open my letters', 'আমার চিঠি খোলো')}
          </button>
        ) : (
          <>
            <button type="button" className="google-btn" style={{ marginTop: 18 }}
              onClick={google} disabled={busy || !googleConfigured() || (mode === 'signup' && !ageOk)}>
              <GoogleG /> {busy ? t('Opening Google…', 'Google খোলা হচ্ছে…') : t('Continue with Google', 'Google দিয়ে চালিয়ে যাও')}
            </button>
            {mode === 'signup' && !ageOk && googleConfigured() && (
              <p className="note" style={{ marginTop: 8, fontSize: 12.5, textAlign: 'center' }}>
                {t('Confirm you are 16+ below to continue with Google.', 'Google দিয়ে চালিয়ে যেতে নিচে 16+ নিশ্চিত করো।')}
              </p>
            )}
            {!googleConfigured() && (
              <p className="note" style={{ marginTop: 8, fontSize: 12.5, textAlign: 'center' }}>
                {t(
                  'Google sign-in is being set up — please check back soon.',
                  'Google sign-in শীঘ্রই আসছে — আপাতত username + password দিয়ে চালিয়ে যাও।',
                )}
              </p>
            )}
            <div className="divider">{t('or with password', 'অথবা password দিয়ে')}</div>

            <form onSubmit={submit}>
              {mode === 'signup' ? (
                <>
                  <label>{t('Your name', 'তোমার নাম')}</label>
                  <input value={name} onChange={(e) => setName(e.target.value)}
                    placeholder={t('e.g. Arefin', 'যেমন Arefin')} autoComplete="name" required />
                  <label>{t('Username — this becomes your link', 'Username — এটাই তোমার link হবে')}</label>
                  <input
                    value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())}
                    placeholder={t('e.g. arefin', 'যেমন arefin')}
                    autoCapitalize="none" autoCorrect="off" autoComplete="username" required
                  />
                  {username.trim().length >= 3 && avail && (
                    <div style={{ fontSize: 13.5, marginTop: 7, color: avail.available ? '#9fd8a8' : '#ff9d9d' }}>
                      {avail.available
                        ? t(`✓ grief/${username.trim()} — this link can be yours`, `✓ grief/${username.trim()} — এই link-টা তোমার হতে পারে`)
                        : avail.reason || t('That username is already taken', 'এই username আগেই নেওয়া')}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <label>{t('Username or email', 'Username অথবা email')}</label>
                  <input value={identifier} onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={t('e.g. arefin', 'যেমন arefin')}
                    autoCapitalize="none" autoCorrect="off" autoComplete="username" required />
                </>
              )}
              <label>{t('Password', 'Password')}</label>
              <input value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" type="password" required
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
              {mode === 'signup' && (
                <div className="check-row">
                  <input type="checkbox" id="age" checked={ageOk} onChange={(e) => setAgeOk(e.target.checked)} />
                  <label htmlFor="age" style={{ margin: 0, fontSize: 14 }}>
                    {t('I am 16 or older, and I agree to the ', 'আমার বয়স 16 বছর বা তার বেশি, আর আমি ')}
                    <a href="/terms">Terms</a>{t(' and ', ' ও ')}
                    <a href="/privacy">Privacy Policy</a>{t('.', ' মেনে নিচ্ছি।')}
                  </label>
                </div>
              )}
              {error && <div className="err">{error}</div>}
              <button className="gold-btn" style={{ marginTop: 18 }}
                disabled={busy || (mode === 'signup' && (!ageOk || (avail && !avail.available)))}>
                {busy
                  ? t('Please wait…', 'একটু অপেক্ষা করো…')
                  : mode === 'signup'
                    ? t('Create my link', 'আমার link বানাও')
                    : t('Sign in', 'Sign in')}
              </button>
            </form>

            <p className="note" style={{ textAlign: 'center', marginTop: 16 }}>
              {mode === 'signup' ? (
                <>
                  {t('Already have an account? ', 'আগেই account আছে? ')}
                  <a href="#" onClick={(e) => { e.preventDefault(); setMode('signin'); setError(''); }}>
                    {t('Sign in', 'Sign in করো')}
                  </a>
                </>
              ) : (
                <>
                  {t("Don't have an account yet? ", 'এখনো account নেই? ')}
                  <a href="#" onClick={(e) => { e.preventDefault(); setMode('signup'); setError(''); }}>
                    {t('Create one', 'নতুন account বানাও')}
                  </a>
                </>
              )}
            </p>
          </>
        )}
      </div>

      <AdsSlot />

      {wall.length > 0 && (
        <>
          <h2 className="serif section-title">{t("Today's letters", 'আজকের চিঠি')} <span className="badge">wall</span></h2>
          {wall.map((l) => (
            <div key={l.id} className="card wall-card">
              <span className="badge">{l.mood}</span>
              <p style={{ marginTop: 12, lineHeight: 1.8 }}>{l.body}</p>
              {l.reply && <div className="reply-box"><b>{l.owner?.displayName}:</b> {l.reply}</div>}
              <p className="note" style={{ marginTop: 10, fontSize: 12.5 }}>
                {timeAgo(l.publishedAt)} · {t('sender unknown', 'প্রেরক অজানা')}
              </p>
            </div>
          ))}
          <button className="ghost-btn" style={{ width: '100%', padding: 13 }}
            onClick={() => router.push('/wall')}>
            {t('See the full wall →', 'পুরো wall দেখো →')}
          </button>
        </>
      )}

      <h2 className="serif section-title"><ShieldCheck size={22} style={{ verticalAlign: -3 }} /> {t('Safety', 'নিরাপত্তা')}</h2>
      <div className="card">
        <ul className="prose" style={{ paddingLeft: 18 }}>
          <li>{t(
            "A sender's name, number, or photo is never stored — only a hashed fingerprint, used for blocking and rate limits.",
            'প্রেরকের নাম, নম্বর, ছবি — কিছুই store হয় না। শুধু hashed fingerprint, block/rate-limit-এর জন্য।',
          )}</li>
          <li>{t(
            "There are no hints about who sent a letter, and money can't buy them. Safety is never a paid feature.",
            'কে পাঠিয়েছে তার কোনো hint নেই, টাকা দিয়েও জানা যাবে না। Safety কখনো paid না।',
          )}</li>
          <li>{t(
            'Abusive language, phone or payment numbers, links, and social handles are caught by our filters.',
            'খারাপ ভাষা, ফোন/পেমেন্ট নম্বর, link, handle — filter-এ আটকে যায়।',
          )}</li>
          <li>{t(
            "Report, block, set your own blocked words, or pause your inbox — you're in control.",
            'Report, block, নিজের blocked words, pause inbox — সব তোমার হাতে।',
          )}</li>
          <li>
            {t(
              'Letters that mention self-harm show support resources: find a helpline anywhere in the world at ',
              'মন খারাপের চিঠিতে সহায়তার নম্বর দেখানো হয়: সারা বিশ্বের helpline পাবে ',
            )}
            <a href="https://findahelpline.org" target="_blank" rel="noreferrer">findahelpline.org</a>
            {t(
              ', or text HOME to 741741 for the Crisis Text Line (US). In Bangladesh, Kaan Pete Roi is available at 09612-119911.',
              '-এ, অথবা Crisis Text Line (US)-এ HOME লিখে 741741-এ পাঠাও। বাংলাদেশে Kaan Pete Roi: 09612-119911।',
            )}
          </li>
        </ul>
      </div>

      <h2 className="serif section-title"><Crown size={22} style={{ verticalAlign: -3 }} /> {t('Premium — coming soon', 'Premium — শীঘ্রই')}</h2>
      <div className="grid2">
        <div className="card">
          <div className="serif" style={{ fontSize: 20 }}>Cosmetic pack</div>
          <p className="note" style={{ marginTop: 8 }}>
            {t(
              'Elegant themes like Royal Gold Foil and Aurora Ink, plus a badge.',
              'Royal Gold Foil, Aurora Ink-এর মতো posh theme + badge।',
            )}
          </p>
          <div style={{ marginTop: 12 }}><span className="badge premium">$0.99–$1.99 · {t('coming soon', 'শীঘ্রই')}</span></div>
        </div>
        <div className="card">
          <div className="serif" style={{ fontSize: 20 }}>Grief Plus</div>
          <p className="note" style={{ marginTop: 8 }}>
            {t(
              'Every premium theme, a special seal, and profile styling — looks only, never safety.',
              'সব premium theme, বিশেষ seal, profile সাজানো — শুধু সাজ, safety না।',
            )}
          </p>
          <div style={{ marginTop: 12 }}><span className="badge premium">$1.99–$2.99{t('/month', '/মাস')} · {t('coming soon', 'শীঘ্রই')}</span></div>
        </div>
      </div>
      <p className="note" style={{ marginTop: 12, fontSize: 13 }}>
        <Heart size={13} style={{ verticalAlign: -2 }} /> {t(
          "We will never charge for a sender's identity or for safety — that's our promise.",
          'প্রেরকের পরিচয় বা safety-র জন্য কখনো টাকা নেওয়া হবে না — এটা আমাদের প্রতিশ্রুতি।',
        )}
      </p>

      <h2 className="serif section-title">{t('Frequently asked questions', 'সাধারণ প্রশ্ন')}</h2>
      <div className="faq">
        <details>
          <summary>{t('Can I find out who sent a letter?', 'কে চিঠি পাঠিয়েছে, জানা যাবে?')}</summary>
          <p>{t(
            "No. We don't store the sender's identity at all, so there's nothing to sell or hint at.",
            'না। আমরা প্রেরকের পরিচয় store-ই করি না, তাই বিক্রি বা hint দেওয়ার কিছু নেই।',
          )} {t(TRUST_PROMISE_EN, TRUST_PROMISE)}</p>
        </details>
        <details>
          <summary>{t('Are letters really anonymous?', 'চিঠি কি সত্যিই anonymous?')}</summary>
          <p>{t(
            "Yes. Letters can be sent with no name, number, or account. We only keep a hashed fingerprint for rate limits and blocking — it can't identify anyone.",
            'হ্যাঁ। নাম, নম্বর, account ছাড়াই চিঠি পাঠানো যায়। শুধু একটা hashed fingerprint থাকে rate-limit আর block-এর জন্য — সেটা দিয়ে কাউকে চেনা যায় না।',
          )}</p>
        </details>
        <details>
          <summary>{t('What if I get a hurtful letter?', 'খারাপ চিঠি এলে কী করব?')}</summary>
          <p>{t(
            'Report it, block the sender, add your own blocked words, or pause your inbox. Our filters already catch most abusive language before it reaches you.',
            'Report করো, প্রেরককে block করো, নিজের blocked words যোগ করো, বা inbox pause করে দাও। Filter আগেই বেশিরভাগ খারাপ ভাষা আটকে দেয়।',
          )}</p>
        </details>
        <details>
          <summary>{t('Will my letters appear on the wall?', 'Wall-এ আমার চিঠি যাবে?')}</summary>
          <p>{t(
            'Only if you publish them yourself. Every letter is private by default.',
            'শুধু তুমি নিজে publish করলেই। Default-এ সব চিঠি private।',
          )}</p>
        </details>
        <details>
          <summary>{t('How old do I need to be?', 'বয়স কত লাগবে?')}</summary>
          <p>{t('Grief is for people aged 16 and over.', 'Grief 16+ দের জন্য।')}</p>
        </details>
      </div>

      <Footer />
    </main>
  );
}
