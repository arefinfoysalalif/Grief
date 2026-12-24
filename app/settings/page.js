'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, BellOff, Crown, Download, Trash2, RefreshCw } from 'lucide-react';
import {
  api, getToken, clearSession, setSession, downloadUrl,
} from '../../lib/client';
import { TopBar, Footer } from '../ui';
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
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pushOn, setPushOn] = useState(false);
  const [blockedText, setBlockedText] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [rotatePin, setRotatePin] = useState('');
  const [pin, setPin] = useState('');
  const [nextPin, setNextPin] = useState('');
  const [deletePin, setDeletePin] = useState('');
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
        throw new Error('এই browser-এ push notification চলবে না — app install করে দেখো');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Notification permission দেওয়া হয়নি');
      const { publicKey } = await api('pushPublicKey', { token });
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      await api('pushSubscribe', { token, subscription: sub.toJSON() });
      setPushOn(true);
    }, 'Push notification চালু হয়েছে — চিঠি এলে জানতে পারবে');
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
    }, 'Push notification বন্ধ হয়েছে');
  }

  async function exportData() {
    await run(async () => {
      const d = await api('exportData', { token });
      const blob = new Blob([JSON.stringify(d.export, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      downloadUrl(url, 'grief-my-data.json');
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'তোমার data download হচ্ছে');
  }

  if (!profile) {
    return (
      <main className="wrap"><TopBar /><div className="spinner" /><Footer /></main>
    );
  }

  return (
    <main className="wrap">
      <TopBar right={(
        <button className="ghost-btn" onClick={() => router.push('/inbox')}>আমার চিঠি</button>
      )} />
      <h1 className="serif" style={{ fontSize: 32, marginTop: 14 }}>Settings</h1>
      {notice && <p className="note" style={{ color: '#9fd8a8', marginTop: 10 }}>{notice}</p>}
      {error && <div className="err">{error}</div>}

      <h2 className="serif section-title">Profile</h2>
      <div className="card">
        <ProfileForm
          profile={profile}
          needUsername={false}
          saveLabel="Profile save করো"
          onSave={async (fields) => {
            const d = await api('updateProfile', { token, ...fields });
            setProfile(d.profile);
            setNotice('Profile save হয়েছে');
          }}
        />
      </div>

      <h2 className="serif section-title">Notification</h2>
      <div className="card">
        <Toggle label="Push notification"
          hint="নতুন চিঠি এলে phone-এ জানাবে (চিঠির লেখা notification-এ যাবে না)"
          value={profile.prefs.push}
          onChange={(v) => run(() => api('updateSettings', { token, prefs: { push: v } }))} />
        <Toggle label="Email notification"
          hint={profile.email
            ? `নতুন চিঠি এলে ${profile.email}-এ email যাবে`
            : 'Google দিয়ে login করলে email notification পাওয়া যাবে'}
          value={profile.prefs.email}
          onChange={(v) => run(() => api('updateSettings', { token, prefs: { email: v } }))} />
        <div className="actions">
          {pushOn ? (
            <button className="ghost-btn" onClick={disablePush}>
              <BellOff size={15} style={{ verticalAlign: -2 }} /> এই device-এ push বন্ধ করো
            </button>
          ) : (
            <button className="ghost-btn" onClick={enablePush}>
              <Bell size={15} style={{ verticalAlign: -2 }} /> এই device-এ push চালু করো
            </button>
          )}
        </div>
      </div>

      <h2 className="serif section-title">গোপনীয়তা ও নিরাপত্তা</h2>
      <div className="card">
        <Toggle label="Inbox pause করো"
          hint="চালু থাকলে কেউ নতুন চিঠি পাঠাতে পারবে না"
          value={profile.paused}
          onChange={(v) => run(
            () => api('updateSettings', { token, paused: v }),
            v ? 'Inbox pause হয়েছে' : 'Inbox আবার চালু হয়েছে',
          )} />
        <Toggle label="Private mode"
          hint="Wall ও sitemap-এ profile দেখাবে না, চিঠির সংখ্যা লুকানো থাকবে"
          value={profile.privateMode}
          onChange={(v) => run(() => api('updateSettings', { token, privateMode: v }))} />

        <label>আমার blocked words (প্রতি লাইনে একটা)</label>
        <textarea rows={4} value={blockedText}
          onChange={(e) => setBlockedText(e.target.value)}
          placeholder={'যে শব্দ থাকলে চিঠি আসবে না…'} />
        <button className="ghost-btn" style={{ marginTop: 12 }}
          onClick={() => run(
            () => api('updateSettings', {
              token,
              customBlocked: blockedText.split('\n').map((w) => w.trim()).filter(Boolean),
            }),
            'Blocked words save হয়েছে',
          )}>
          Blocked words save করো
        </button>
      </div>

      <h2 className="serif section-title">Link বদলাও</h2>
      <div className="card">
        <p className="note">
          এখনকার link: <b>/{profile.username}</b>। বদলালে পুরনো link আর কাজ করবে না,
          কিন্তু সব চিঠি নতুন link-এ চলে আসবে।
        </p>
        <label>নতুন username</label>
        <input value={newUsername} autoCapitalize="none" autoCorrect="off"
          onChange={(e) => setNewUsername(e.target.value.toLowerCase())}
          placeholder="যেমন notun-naam" />
        {profile.hasPin && (
          <>
            <label>বর্তমান PIN</label>
            <input value={rotatePin} type="password" inputMode="numeric"
              onChange={(e) => setRotatePin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="••••" />
          </>
        )}
        <button className="ghost-btn" style={{ marginTop: 16 }}
          onClick={() => {
            if (!confirm('Link বদলালে পুরনো link ভেঙে যাবে। নিশ্চিত?')) return;
            run(async () => {
              const d = await api('changeUsername', { token, newUsername, pin: rotatePin });
              setSession(token, d.profile.username);
            }, 'নতুন link তৈরি — share করো!');
          }}>
          <RefreshCw size={15} style={{ verticalAlign: -2 }} /> Link বদলাও
        </button>
      </div>

      <h2 className="serif section-title">{profile.hasPin ? 'PIN বদলাও' : 'PIN বসাও'}</h2>
      <div className="card">
        {!profile.hasPin && (
          <p className="note">Google ছাড়াও PIN দিয়ে login করতে চাইলে PIN বসিয়ে নাও।</p>
        )}
        {profile.hasPin && (
          <>
            <label>বর্তমান PIN</label>
            <input value={pin} type="password" inputMode="numeric"
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="••••" />
          </>
        )}
        <label>নতুন PIN (4–8 সংখ্যা)</label>
        <input value={nextPin} type="password" inputMode="numeric"
          onChange={(e) => setNextPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
          placeholder="••••" />
        <button className="ghost-btn" style={{ marginTop: 16 }}
          onClick={() => run(
            () => api('changePin', { token, pin, nextPin }),
            'PIN বদলে গেছে',
          )}>
          PIN save করো
        </button>
      </div>

      <h2 className="serif section-title"><Crown size={22} style={{ verticalAlign: -3 }} /> Premium</h2>
      <div className="grid2">
        <div className="card">
          <div className="serif" style={{ fontSize: 20 }}>Cosmetic pack</div>
          <p className="note" style={{ marginTop: 8 }}>Posh theme + badge pack।</p>
          <div style={{ marginTop: 12 }}><span className="badge premium">৳49–99 · শীঘ্রই</span></div>
        </div>
        <div className="card">
          <div className="serif" style={{ fontSize: 20 }}>Grief Plus</div>
          <p className="note" style={{ marginTop: 8 }}>সব premium theme ও সাজ।</p>
          <div style={{ marginTop: 12 }}><span className="badge premium">৳99–149/মাস · শীঘ্রই</span></div>
        </div>
      </div>
      <p className="note" style={{ marginTop: 12, fontSize: 13 }}>
        Safety, block, report, প্রেরকের গোপনীয়তা — এগুলো সবার জন্য free, সবসময়।
      </p>

      <h2 className="serif section-title">আমার data</h2>
      <div className="card">
        <p className="note">তোমার profile আর সব চিঠি JSON file-এ download করো।</p>
        <button className="ghost-btn" style={{ marginTop: 14 }} onClick={exportData}>
          <Download size={15} style={{ verticalAlign: -2 }} /> আমার data export করো
        </button>
      </div>

      <h2 className="serif section-title" style={{ color: '#ff9d9d' }}>Account মুছো</h2>
      <div className="card" style={{ borderColor: '#5e2a30' }}>
        <p className="note">
          Account মুছলে profile, link আর সব চিঠি চিরতরে মুছে যাবে। ফেরত আনা যাবে না।
        </p>
        {profile.hasPin && (
          <>
            <label>বর্তমান PIN</label>
            <input value={deletePin} type="password" inputMode="numeric"
              onChange={(e) => setDeletePin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="••••" />
          </>
        )}
        <label>নিশ্চিত করতে DELETE লিখো</label>
        <input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)}
          placeholder="DELETE" autoCapitalize="characters" />
        <button className="ghost-btn danger" style={{ marginTop: 16 }}
          disabled={deleteConfirm !== 'DELETE'}
          onClick={() => {
            if (!confirm('সত্যিই account মুছে ফেলবে? সব চিঠি হারিয়ে যাবে।')) return;
            run(async () => {
              await api('deleteAccount', { token, pin: deletePin, confirm: deleteConfirm });
              clearSession();
              router.push('/');
            });
          }}>
          <Trash2 size={15} style={{ verticalAlign: -2 }} /> Account চিরতরে মুছো
        </button>
      </div>

      <Footer />
    </main>
  );
}
