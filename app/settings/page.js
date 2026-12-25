'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, BellOff, Crown, Download, Trash2, RefreshCw } from 'lucide-react';
import {
  api, getToken, clearSession, setSession, downloadUrl,
} from '../../lib/client';
import { useLang } from '../../lib/i18n';
import { TopBar, Footer, LangToggle } from '../ui';
import ProfileForm from '../profile-form';

function Toggle({ label, hint, value, onChange }) {
  return (
    <div className="toggle-row">
      <div>
        <div style={{ fontWeight: 600 }}>{label}</div>
        {hint && <div className="note" style={{ fontSize: 13 }}>{hint}</div>}
      </div>
      <button type="button" role="switch" aria-checked={value}
        className={'switch' + (value ? ' on' : '')}
        onClick={() => onChange(!value)} />
    </div>
  );
}

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

export default function Settings() {
  const router = useRouter();
  const { t } = useLang();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pushOn, setPushOn] = useState(false);
  const [blockedText, setBlockedText] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const token = typeof window !== 'undefined' ? getToken() : null;

  const load = useCallback(async () => {
    const d = await api('me', { token: getToken() });
    setProfile(d.profile);
    setBlockedText((d.profile.customBlocked || []).join('\n'));
  }, []);

  useEffect(() => {
    if (!getToken()) { router.replace('/inbox'); return; }
    load().catch(() => router.replace('/inbox'));
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setPushOn(!!sub))
        .catch(() => {});
    }
  }, [load, router]);

  async function run(fn, msg) {
    setError(''); setNotice('');
    try {
      await fn();
      if (msg) setNotice(msg);
      await load();
    } catch (ex) { setError(ex.message); }
  }

  async function enablePush() {
    await run(async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window))
        throw new Error(t("Push notifications don't work in this browser — try installing the app", 'এই browser-এ push notification চলবে না — app install করে দেখো'));
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error(t('Notification permission was not granted', 'Notification permission দেওয়া হয়নি'));
      const { publicKey } = await api('pushPublicKey', { token });
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      await api('pushSubscribe', { token, subscription: sub.toJSON() });
      setPushOn(true);
    }, t("Push notifications are on — you'll know when a letter arrives", 'Push notification চালু হয়েছে — চিঠি এলে জানতে পারবে'));
  }

  async function disablePush() {
    await run(async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await api('pushUnsubscribe', { token, endpoint: sub.endpoint });
        await sub.unsubscribe().catch(() => {});
      }
      setPushOn(false);
    }, t('Push notifications are off', 'Push notification বন্ধ হয়েছে'));
  }

  async function exportData() {
    await run(async () => {
      const d = await api('exportData', { token });
      const blob = new Blob([JSON.stringify(d.export, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      downloadUrl(url, 'grief-my-data.json');
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, t('Your data is downloading', 'তোমার data download হচ্ছে'));
  }

  if (!profile) {
    return (
      <main className="wrap"><TopBar /><div className="spinner" /><Footer /></main>
    );
  }

  return (
    <main className="wrap">
      <TopBar right={(
        <>
          <LangToggle />
          <button className="ghost-btn" onClick={() => router.push('/inbox')}>{t('My letters', 'আমার চিঠি')}</button>
        </>
      )} />
      <h1 className="serif" style={{ fontSize: 32, marginTop: 14 }}>Settings</h1>
      {notice && <p className="note" style={{ color: '#9fd8a8', marginTop: 10 }}>{notice}</p>}
      {error && <div className="err">{error}</div>}

      <h2 className="serif section-title">Profile</h2>
      <div className="card">
        <ProfileForm
          profile={profile}
          needUsername={false}
          saveLabel={t('Save profile', 'Profile save করো')}
          onSave={async (fields) => {
            const d = await api('updateProfile', { token, ...fields });
            setProfile(d.profile);
            setNotice(t('Profile saved', 'Profile save হয়েছে'));
          }}
        />
      </div>

      <h2 className="serif section-title">Notification</h2>
      <div className="card">
        <Toggle label="Push notification"
          hint={t("We'll let your phone know when a new letter arrives (the letter itself never appears in the notification)", 'নতুন চিঠি এলে phone-এ জানাবে (চিঠির লেখা notification-এ যাবে না)')}
          value={profile.prefs.push}
          onChange={(v) => run(() => api('updateSettings', { token, prefs: { push: v } }))} />
        <Toggle label="Email notification"
          hint={profile.email
            ? t(`We'll email ${profile.email} when a new letter arrives`, `নতুন চিঠি এলে ${profile.email}-এ email যাবে`)
            : t('Email notifications are available when you sign in with Google', 'Google দিয়ে login করলে email notification পাওয়া যাবে')}
          value={profile.prefs.email}
          onChange={(v) => run(() => api('updateSettings', { token, prefs: { email: v } }))} />
        <div className="actions">
          {pushOn ? (
            <button className="ghost-btn" onClick={disablePush}>
              <BellOff size={15} style={{ verticalAlign: -2 }} /> {t('Turn off push on this device', 'এই device-এ push বন্ধ করো')}
            </button>
          ) : (
            <button className="ghost-btn" onClick={enablePush}>
              <Bell size={15} style={{ verticalAlign: -2 }} /> {t('Turn on push on this device', 'এই device-এ push চালু করো')}
            </button>
          )}
        </div>
      </div>

      <h2 className="serif section-title">{t('Privacy & safety', 'গোপনীয়তা ও নিরাপত্তা')}</h2>
      <div className="card">
        <Toggle label={t('Pause inbox', 'Inbox pause করো')}
          hint={t('While this is on, no one can send you new letters', 'চালু থাকলে কেউ নতুন চিঠি পাঠাতে পারবে না')}
          value={profile.paused}
          onChange={(v) => run(
            () => api('updateSettings', { token, paused: v }),
            v ? t('Inbox paused', 'Inbox pause হয়েছে') : t('Inbox is back on', 'Inbox আবার চালু হয়েছে'),
          )} />
        <Toggle label="Private mode"
          hint={t("Your profile won't appear on the wall or sitemap, and your letter count stays hidden", 'Wall ও sitemap-এ profile দেখাবে না, চিঠির সংখ্যা লুকানো থাকবে')}
          value={profile.privateMode}
          onChange={(v) => run(() => api('updateSettings', { token, privateMode: v }))} />

        <label>{t('My blocked words (one per line)', 'আমার blocked words (প্রতি লাইনে একটা)')}</label>
        <textarea rows={4} value={blockedText}
          onChange={(e) => setBlockedText(e.target.value)}
          placeholder={t('Letters containing these words will be blocked…', 'যে শব্দ থাকলে চিঠি আসবে না…')} />
        <button className="ghost-btn" style={{ marginTop: 12 }}
          onClick={() => run(
            () => api('updateSettings', {
              token,
              customBlocked: blockedText.split('\n').map((w) => w.trim()).filter(Boolean),
            }),
            t('Blocked words saved', 'Blocked words save হয়েছে'),
          )}>
          {t('Save blocked words', 'Blocked words save করো')}
        </button>
      </div>

      <h2 className="serif section-title">{t('Change your link', 'Link বদলাও')}</h2>
      <div className="card">
        <p className="note">
          {t('Your current link: ', 'এখনকার link: ')}<b>/{profile.username}</b>
          {t(
            '. If you change it, the old link will stop working, but all your letters will move to the new one.',
            '। বদলালে পুরনো link আর কাজ করবে না, কিন্তু সব চিঠি নতুন link-এ চলে আসবে।',
          )}
        </p>
        <label>{t('New username', 'নতুন username')}</label>
        <input value={newUsername} autoCapitalize="none" autoCorrect="off"
          onChange={(e) => setNewUsername(e.target.value.toLowerCase())}
          placeholder={t('e.g. new-name', 'যেমন notun-naam')} />
        <button className="ghost-btn" style={{ marginTop: 16 }}
          onClick={() => {
            if (!confirm(t('Changing your link will break the old one. Are you sure?', 'Link বদলালে পুরনো link ভেঙে যাবে। নিশ্চিত?'))) return;
            run(async () => {
              const d = await api('changeUsername', { token, newUsername });
              setSession(token, d.profile.username);
            }, t('Your new link is ready — share it!', 'নতুন link তৈরি — share করো!'));
          }}>
          <RefreshCw size={15} style={{ verticalAlign: -2 }} /> {t('Change link', 'Link বদলাও')}
        </button>
      </div>

      <h2 className="serif section-title">{t('Change password', 'Password বদলাও')}</h2>
      <div className="card">
        <label>{t('Current password', 'বর্তমান password')}</label>
        <input value={currentPassword} type="password" autoComplete="current-password"
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="••••••••" />
        <label>{t('New password', 'নতুন password')}</label>
        <input value={nextPassword} type="password" autoComplete="new-password"
          onChange={(e) => setNextPassword(e.target.value)}
          placeholder="••••••••" />
        <button className="ghost-btn" style={{ marginTop: 16 }}
          onClick={() => run(
            () => api('changePassword', { token, currentPassword, nextPassword }),
            t('Password changed', 'Password বদলে গেছে'),
          )}>
          {t('Save password', 'Password save করো')}
        </button>
      </div>

      <h2 className="serif section-title"><Crown size={22} style={{ verticalAlign: -3 }} /> Premium</h2>
      <div className="grid2">
        <div className="card">
          <div className="serif" style={{ fontSize: 20 }}>Cosmetic pack</div>
          <p className="note" style={{ marginTop: 8 }}>{t('Elegant theme + badge pack.', 'Posh theme + badge pack।')}</p>
          <div style={{ marginTop: 12 }}><span className="badge premium">$0.99–$1.99 · {t('coming soon', 'শীঘ্রই')}</span></div>
        </div>
        <div className="card">
          <div className="serif" style={{ fontSize: 20 }}>Grief Plus</div>
          <p className="note" style={{ marginTop: 8 }}>{t('Every premium theme and styling option.', 'সব premium theme ও সাজ।')}</p>
          <div style={{ marginTop: 12 }}><span className="badge premium">$1.99–$2.99{t('/month', '/মাস')} · {t('coming soon', 'শীঘ্রই')}</span></div>
        </div>
      </div>
      <p className="note" style={{ marginTop: 12, fontSize: 13 }}>
        {t('Safety, blocking, reporting, and sender anonymity are free for everyone, always.', 'Safety, block, report, প্রেরকের গোপনীয়তা — এগুলো সবার জন্য free, সবসময়।')}
      </p>

      <h2 className="serif section-title">{t('My data', 'আমার data')}</h2>
      <div className="card">
        <p className="note">{t('Download your profile and all your letters as a JSON file.', 'তোমার profile আর সব চিঠি JSON file-এ download করো।')}</p>
        <button className="ghost-btn" style={{ marginTop: 14 }} onClick={exportData}>
          <Download size={15} style={{ verticalAlign: -2 }} /> {t('Export my data', 'আমার data export করো')}
        </button>
      </div>

      <h2 className="serif section-title" style={{ color: '#ff9d9d' }}>{t('Delete account', 'Account মুছো')}</h2>
      <div className="card" style={{ borderColor: '#5e2a30' }}>
        <p className="note">
          {t(
            'Deleting your account permanently removes your profile, link, and all your letters. This cannot be undone.',
            'Account মুছলে profile, link আর সব চিঠি চিরতরে মুছে যাবে। ফেরত আনা যাবে না।',
          )}
        </p>
        <label>{t('Your password', 'তোমার password')}</label>
        <input value={deletePassword} type="password" autoComplete="current-password"
          onChange={(e) => setDeletePassword(e.target.value)}
          placeholder="••••••••" />
        <label>{t('Type DELETE to confirm', 'নিশ্চিত করতে DELETE লিখো')}</label>
        <input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)}
          placeholder="DELETE" autoCapitalize="characters" />
        <button className="ghost-btn danger" style={{ marginTop: 16 }}
          disabled={deleteConfirm !== 'DELETE'}
          onClick={() => {
            if (!confirm(t('Really delete your account? All your letters will be lost.', 'সত্যিই account মুছে ফেলবে? সব চিঠি হারিয়ে যাবে।'))) return;
            run(async () => {
              await api('deleteAccount', { token, password: deletePassword, confirm: deleteConfirm });
              clearSession();
              router.push('/');
            });
          }}>
          <Trash2 size={15} style={{ verticalAlign: -2 }} /> {t('Delete account permanently', 'Account চিরতরে মুছো')}
        </button>
      </div>

      <Footer />
    </main>
  );
}
