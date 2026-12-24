'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Moon, Sun, X, Download } from 'lucide-react';
import { TRUST_PROMISE } from '../lib/themes';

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

export function ThemeToggle() {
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
    <button className="ghost-btn" onClick={toggle} aria-label="Theme বদলাও" style={{ padding: '8px 12px' }}>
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
        <ThemeToggle />
        {right}
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <div className="footer">
      <p style={{ maxWidth: 440, margin: '0 auto 10px' }}>🔒 {TRUST_PROMISE}</p>
      <p>
        <a href="/wall">আজকের চিঠি</a> · <a href="/privacy">Privacy</a> ·{' '}
        <a href="/terms">Terms</a> · <a href="/inbox">আমার চিঠি</a>
      </p>
      <span className="serif" style={{ letterSpacing: '.14em' }}>
        GRIEF<span style={{ color: 'var(--gold)' }}>.</span>
      </span>{' '}
      — নাম ছাড়া মনের কথা
    </div>
  );
}

// Ads placeholder — off unless NEXT_PUBLIC_ADS=1.
export function AdsSlot() {
  if (process.env.NEXT_PUBLIC_ADS !== '1') return null;
  return <div className="ads-slot">বিজ্ঞাপন · Ad slot (placeholder)</div>;
}

export function InstallBanner() {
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
      <span style={{ flex: 1 }}>Grief phone-এ install করো — চিঠি এলে notification পাবে।</span>
      <button className="ghost-btn" onClick={async () => {
        promptEvent.prompt();
        await promptEvent.userChoice.catch(() => {});
        setDismissed(true);
      }}>
        <Download size={15} style={{ verticalAlign: -2 }} /> Install
      </button>
      <button className="ghost-btn" aria-label="বন্ধ করো" style={{ padding: '8px 10px' }}
        onClick={() => { localStorage.setItem('grief-install-dismissed', '1'); setDismissed(true); }}>
        <X size={15} />
      </button>
    </div>
  );
}

// Supportive interstitial for self-harm signals.
export function SupportBox() {
  return (
    <div className="support-box">
      <div className="serif" style={{ fontSize: 20 }}>তুমি একা না। 💛</div>
      <p style={{ marginTop: 8 }}>
        মনটা খুব ভারী লাগলে কারো সঙ্গে কথা বলো — নাম না বললেও চলবে।
      </p>
      <p style={{ marginTop: 8 }}>
        <b>Kaan Pete Roi</b> (কান পেতে রই):{' '}
        <a href="tel:09612119911">09612-119911</a> — প্রতিদিন বিকেল ৩টা থেকে রাত ৩টা,
        সম্পূর্ণ গোপন।
      </p>
      <p style={{ marginTop: 8 }}>
        জরুরি বিপদে: <b>999</b> (জাতীয় জরুরি সেবা)।
      </p>
    </div>
  );
}
