'use client';
import { useEffect, useState } from 'react';
import { Crown, Camera } from 'lucide-react';
import { api, compressImage } from '../lib/client';
import { THEMES, AVATAR_COLORS, PROMPTS, PROMPTS_BN } from '../lib/themes';
import { useLang } from '../lib/i18n';
import { Avatar } from './ui';

// Shared profile editor: username (onboarding only), display name, bio,
// avatar (photo upload compressed <=200KB, or initial + colour), theme
// (premium locked), prompt question.
export default function ProfileForm({ profile, needUsername, onSave, saveLabel }) {
  const { t } = useLang();
  const [username, setUsername] = useState(profile.username || '');
  const [avail, setAvail] = useState(null);
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [avatar, setAvatar] = useState(profile.avatar || null);
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor || AVATAR_COLORS[0]);
  const [theme, setTheme] = useState(profile.theme || 'ink-gold');
  const [prompt, setPrompt] = useState(profile.prompt || PROMPTS[0]);
  const [ageOk, setAgeOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!needUsername) return;
    const u = username.trim().toLowerCase();
    if (u.length < 3) { setAvail(null); return; }
    const t = setTimeout(() => {
      api('checkUsername', { username: u }).then(setAvail).catch(() => setAvail(null));
    }, 350);
    return () => clearTimeout(t);
  }, [username, needUsername]);

  async function pickPhoto(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try { setAvatar(await compressImage(file)); } catch { setError(t('That photo couldn’t be read', 'ছবিটা পড়া গেল না')); }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await onSave({
        ...(needUsername ? { username, ageConfirmed: ageOk } : {}),
        displayName, bio, avatar, avatarColor, theme, prompt,
      });
    } catch (ex) { setError(ex.message); setBusy(false); }
  }

  return (
    <form onSubmit={submit}>
      <div style={{ textAlign: 'center' }}>
        <Avatar profile={{ displayName, avatar, avatarColor }} size={96} />
        <div className="actions" style={{ justifyContent: 'center' }}>
          <label className="ghost-btn" style={{ margin: 0, cursor: 'pointer' }}>
            <Camera size={15} style={{ verticalAlign: -2 }} /> {t('Add a photo', 'ছবি দাও')}
            <input type="file" accept="image/*" hidden onChange={pickPhoto} />
          </label>
          {avatar && (
            <button type="button" className="ghost-btn" onClick={() => setAvatar(null)}>
              {t('Remove photo', 'ছবি সরাও')}
            </button>
          )}
        </div>
        {!avatar && (
          <>
            <p className="note" style={{ marginTop: 12, fontSize: 13 }}>
              {t('Or use your initial — pick a colour', 'অথবা নামের প্রথম অক্ষর — রঙ বেছে নাও')}
            </p>
            <div className="swatch-row" style={{ justifyContent: 'center' }}>
              {AVATAR_COLORS.map((c) => (
                <button type="button" key={c} aria-label={t('Colour ', 'রঙ ') + c}
                  className={'color-dot' + (avatarColor === c ? ' on' : '')}
                  style={{ background: c }} onClick={() => setAvatarColor(c)} />
              ))}
            </div>
          </>
        )}
      </div>

      {needUsername && (
        <>
          <label>{t('Username — this becomes your link', 'Username — এটাই তোমার link হবে')}</label>
          <input value={username} required autoCapitalize="none" autoCorrect="off"
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            placeholder={t('e.g. alex', 'যেমন arefin')} />
          {username.trim().length >= 3 && avail && (
            <div style={{ fontSize: 13.5, marginTop: 7, color: avail.available ? '#9fd8a8' : '#ff9d9d' }}>
              {avail.available
                ? `✓ grief/${username.trim()} — ${t('this link can be yours', 'এই link-টা তোমার হতে পারে')}`
                : avail.reason || t('That username is already taken', 'এই username আগেই নেওয়া')}
            </div>
          )}
        </>
      )}

      <label>{t('Name (shown on your link)', 'নাম (link-এ দেখাবে)')}</label>
      <input value={displayName} maxLength={40}
        onChange={(e) => setDisplayName(e.target.value)} placeholder={t('e.g. Alex', 'যেমন Arefin')} />

      <label>{t('Bio (160 characters)', 'Bio (160 অক্ষর)')}</label>
      <textarea rows={2} value={bio} maxLength={160}
        onChange={(e) => setBio(e.target.value)}
        placeholder={t('I love hearing the words people can’t say out loud…', 'নাম ছাড়া মনের কথা শুনতে ভালো লাগে…')} />
      <div style={{ textAlign: 'right', fontSize: 12.5, color: 'var(--dim)' }}>{bio.length}/160</div>

      <label>{t('Cover theme', 'Cover theme')}</label>
      <div className="grid2">
        {THEMES.map((t) => {
          const locked = t.premium && !profile.premium;
          return (
            <button type="button" key={t.id}
              className={'theme-swatch' + (theme === t.id ? ' on' : '') + (locked ? ' locked' : '')}
              style={{ background: t.css }}
              onClick={() => { if (!locked) setTheme(t.id); }}>
              {t.name}
              {t.premium && (
                <span className="badge premium" style={{ display: 'block', width: 'fit-content', marginTop: 6 }}>
                  <Crown size={11} style={{ verticalAlign: -1 }} /> {t('Premium — coming soon', 'Premium — শীঘ্রই')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <label>{t('Your question — people see this when they come to write to you', 'তোমার প্রশ্ন — চিঠি লিখতে এসে মানুষ এটা দেখবে')}</label>
      <div className="chips">
        {PROMPTS.map((p, i) => (
          <button type="button" key={p} className={'chip' + (prompt === p ? ' on' : '')}
            onClick={() => setPrompt(p)} style={{ textAlign: 'left' }}>
            {t(p, PROMPTS_BN[i] || p)}
          </button>
        ))}
      </div>
      <input value={prompt} maxLength={140} style={{ marginTop: 12 }}
        onChange={(e) => setPrompt(e.target.value)} placeholder={t('Write your own question', 'নিজের প্রশ্ন লিখো')} />

      {needUsername && (
        <div className="check-row">
          <input type="checkbox" id="age-onb" checked={ageOk}
            onChange={(e) => setAgeOk(e.target.checked)} />
          <label htmlFor="age-onb" style={{ margin: 0, fontSize: 14 }}>
            {t('I am 16 or older, and I agree to the', 'আমার বয়স 16 বছর বা তার বেশি, আর আমি')}{' '}
            <a href="/terms">Terms</a> {t('and', 'ও')}{' '}
            <a href="/privacy">Privacy Policy</a>{t('.', ' মেনে নিচ্ছি।')}
          </label>
        </div>
      )}

      {error && <div className="err">{error}</div>}
      <button className="gold-btn" style={{ marginTop: 22 }}
        disabled={busy || (needUsername && (!ageOk || (avail && !avail.available)))}>
        {busy ? t('Saving…', 'Save হচ্ছে…') : saveLabel}
      </button>
    </form>
  );
}
