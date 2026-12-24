'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getToken, setSession } from '../../lib/client';
import { TopBar, Footer } from '../ui';
import ProfileForm from '../profile-form';

export default function Onboarding() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = getToken();
    if (!token) { router.replace('/inbox'); return; }
    api('me', { token }).then((d) => setProfile(d.profile))
      .catch(() => router.replace('/inbox'));
  }, [router]);

  async function save(fields) {
    const d = await api('completeOnboarding', { token: getToken(), ...fields });
    setSession(getToken(), d.profile.username);
    router.push('/inbox');
  }

  return (
    <main className="wrap">
      <TopBar />
      <div className="fade-up">
        <h1 className="serif" style={{ fontSize: 32, marginTop: 14 }}>
          তোমার খামটা সাজাও
        </h1>
        <p className="note" style={{ margin: '10px 0 22px' }}>
          {profile && profile.needsOnboarding
            ? 'আর এক ধাপ — username বেছে নাও, তারপর link share করলেই চিঠি আসবে।'
            : 'Profile সাজালে মানুষ চিঠি লিখতে বেশি আগ্রহ পাবে। পরে Settings থেকে বদলাতে পারবে।'}
        </p>
        {error && <div className="err">{error}</div>}
        {!profile ? <div className="spinner" /> : (
          <div className="card">
            <ProfileForm
              profile={profile}
              needUsername={profile.needsOnboarding}
              onSave={save}
              saveLabel="হয়ে গেছে — আমার চিঠি দেখাও"
            />
            {!profile.needsOnboarding && (
              <button className="ghost-btn" style={{ width: '100%', marginTop: 14, padding: 12 }}
                onClick={() => router.push('/inbox')}>
                পরে সাজাবো, এখন inbox-এ যাই
              </button>
            )}
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}
