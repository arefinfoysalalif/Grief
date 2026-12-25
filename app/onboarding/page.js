'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getToken, setSession } from '../../lib/client';
import { TopBar, Footer } from '../ui';
import ProfileForm from '../profile-form';
import { useLang } from '../../lib/i18n';

export default function Onboarding() {
  const router = useRouter();
  const { t } = useLang();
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
          {t('Set up your envelope', 'তোমার খামটা সাজাও')}
        </h1>
        <p className="note" style={{ margin: '10px 0 22px' }}>
          {profile && profile.needsOnboarding
            ? t('One more step: choose your username, then share your link to start receiving letters.',
                'আর এক ধাপ — username বেছে নাও, তারপর link share করলেই চিঠি আসবে।')
            : t('A finished profile makes people more likely to write to you. You can change it later in Settings.',
                'Profile সাজালে মানুষ চিঠি লিখতে বেশি আগ্রহ পাবে। পরে Settings থেকে বদলাতে পারবে।')}
        </p>
        {error && <div className="err">{error}</div>}
        {!profile ? <div className="spinner" /> : (
          <div className="card">
            <ProfileForm
              profile={profile}
              needUsername={profile.needsOnboarding}
              onSave={save}
              saveLabel={t('Done — show me my letters', 'হয়ে গেছে — আমার চিঠি দেখাও')}
            />
            {!profile.needsOnboarding && (
              <button className="ghost-btn" style={{ width: '100%', marginTop: 14, padding: 12 }}
                onClick={() => router.push('/inbox')}>
                {t('I’ll set it up later — take me to my inbox', 'পরে সাজাবো, এখন inbox-এ যাই')}
              </button>
            )}
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}
