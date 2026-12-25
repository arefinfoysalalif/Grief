'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Moon, Sun, X, Download } from 'lucide-react';
import { TRUST_PROMISE_EN, TRUST_PROMISE_BN } from '../lib/themes';
import { useLang } from '../lib/i18n';

export function Avatar({ profile, size = 72 }) {
  const name = (profile && profile.displayName) || 'G';
  if (profile && profile.avatar) {
    return (
      <img className="avatar" src={profile.avatar} alt={name}
        style={{ width: size, height: size, margin: '0 auto' }} />
    );
  }
  return (
    <div className="avatar" aria-hidden="true"
      style={{
        width: size, height: size, margin: '0 auto', fontSize: size * 0.42,
        background: `radial-gradient(circle at 35% 30%, ${(profile && profile.avatarColor) || '#c9a24b'}, #17130c 130%)`,
      }}>
      {name.trim().charAt(0).toUpperCase() || 'G'}
    </div>
  );
}

// BN | EN language toggle (lib/i18n.js persists + broadcasts the choice).
export function LangToggle() {
  const { lang, setLang } = useLang();
  const btn = (l, label) => (
    <button type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
      style={{
        background: 'none', border: 'none', cursor: 'pointer', padding: '4px 2px',
        fontSize: 13, fontWeight: lang === l ? 700 : 400,
        color: lang === l ? 'var(--gold)' : 'var(--dim)',
      }}>
      {label}
    </button>
  );
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}
      aria-label="Language / ভাষা">
      {btn('bn', 'BN')}
      <span style={{ color: 'var(--dim)', fontSize: 12 }}>|</span>
      {btn('en', 'EN')}
    </span>
  );
}

export function ThemeToggle() {
  const { t } = useLang();
  const [light, setLight] = useState(false);
  useEffect(() => {
    setLight(document.documentElement.dataset.theme === 'light');
  }, []);
  function toggle() {
    const next = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('grief-theme', next); } catch {}
    setLight(!light);
  }
  return (
    <button className="ghost-btn" onClick={toggle} aria-label={t('Toggle theme', 'Theme বদলাও')} style={{ padding: '8px 12px' }}>
      {light ? <Moon size={15} /> : <Sun size={15} />}
    </button>
  );
}

export function TopBar({ right }) {
  const router = useRouter();
  return (
    <div className="topbar">
      <button className="wordmark"
        style={{ fontSize: 22, background: 'none', border: 'none', color: 'var(--cream)' }}
        onClick={() => router.push('/')}>
        GRIEF<span className="dot">.</span>
      </button>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <LangToggle />
        <ThemeToggle />
        {right}
      </div>
    </div>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <div className="footer">
      <p style={{ maxWidth: 440, margin: '0 auto 10px' }}>
        🔒 {t(TRUST_PROMISE_EN, TRUST_PROMISE_BN)}
      </p>
      <p>
        <a href="/wall">{t('Today’s letters', 'আজকের চিঠি')}</a> ·{' '}
        <a href="/friends">{t('Friends', 'বন্ধুরা')}</a> ·{' '}
        <a href="/chat">{t('Chat', 'চ্যাট')}</a> ·{' '}
        <a href="/feed">{t('Feed', 'ফিড')}</a> ·{' '}
        <a href="/privacy">Privacy</a> ·{' '}
        <a href="/terms">Terms</a> ·{' '}
        <a href="/inbox">{t('My letters', 'আমার চিঠি')}</a>
      </p>
      <span className="serif" style={{ letterSpacing: '.14em' }}>
        GRIEF<span style={{ color: 'var(--gold)' }}>.</span>
      </span>{' '}
      — {t('say it without your name', 'নাম ছাড়া মনের কথা')}
    </div>
  );
}

// Ads placeholder — off unless NEXT_PUBLIC_ADS=1.
export function AdsSlot() {
  const { t } = useLang();
  if (process.env.NEXT_PUBLIC_ADS !== '1') return null;
  return <div className="ads-slot">{t('Advertisement', 'বিজ্ঞাপন')} · Ad slot (placeholder)</div>;
}

export function InstallBanner() {
  const { t } = useLang();
  const [promptEvent, setPromptEvent] = useState(null);
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => {
    if (localStorage.getItem('grief-install-dismissed')) return;
    const handler = (e) => { e.preventDefault(); setPromptEvent(e); setDismissed(false); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);
  if (dismissed || !promptEvent) return null;
  return (
    <div className="install-banner">
      <span style={{ flex: 1 }}>
        {t('Install Grief on your phone — get notified when a letter arrives.',
          'Grief phone-এ install করো — চিঠি এলে notification পাবে।')}
      </span>
      <button className="ghost-btn" onClick={async () => {
        promptEvent.prompt();
        await promptEvent.userChoice.catch(() => {});
        setDismissed(true);
      }}>
        <Download size={15} style={{ verticalAlign: -2 }} /> Install
      </button>
      <button className="ghost-btn" aria-label={t('Dismiss', 'বন্ধ করো')} style={{ padding: '8px 10px' }}
        onClick={() => { localStorage.setItem('grief-install-dismissed', '1'); setDismissed(true); }}>
        <X size={15} />
      </button>
    </div>
  );
}

// Supportive interstitial for self-harm signals. International resources
// first, plus Kaan Pete Roi (Bangladesh).
export function SupportBox() {
  const { t } = useLang();
  return (
    <div className="support-box">
      <div className="serif" style={{ fontSize: 20 }}>
        {t('You are not alone. 💛', 'তুমি একা না। 💛')}
      </div>
      <p style={{ marginTop: 8 }}>
        {t('If things feel too heavy, please talk to someone — you don’t have to give your name.',
          'মনটা খুব ভারী লাগলে কারো সঙ্গে কথা বলো — নাম না বললেও চলবে।')}
      </p>
      <p style={{ marginTop: 8 }}>
        {t('Find a helpline in your country:', 'তোমার দেশের helpline খুঁজো:')}{' '}
        <a href="https://findahelpline.org" target="_blank" rel="noreferrer">
          findahelpline.org
        </a>
      </p>
      <p style={{ marginTop: 8 }}>
        <b>Crisis Text Line</b> (US):{' '}
        {t('text HOME to 741741', '741741 নম্বরে HOME লিখে text করো')}
      </p>
      <p style={{ marginTop: 8 }}>
        <b>Kaan Pete Roi</b> ({t('Bangladesh', 'কান পেতে রই')}):{' '}
        <a href="tel:09612119911">09612-119911</a> —{' '}
        {t('daily 3pm–3am, completely confidential.',
          'প্রতিদিন বিকেল ৩টা থেকে রাত ৩টা, সম্পূর্ণ গোপন।')}
      </p>
      <p style={{ marginTop: 8 }}>
        {t('In immediate danger, call your local emergency number (911 in the US, 999 in Bangladesh).',
          'জরুরি বিপদে স্থানীয় emergency নম্বরে কল করো (বাংলাদেশে 999, US-এ 911)।')}
      </p>
    </div>
  );
}
