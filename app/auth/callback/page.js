'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, supabaseBrowser, setSession } from '../../../lib/client';
import { TopBar, Footer } from '../../ui';

// Google OAuth lands here (Supabase implicit flow puts the session in the
// URL hash; supabase-js reads it). We send the access token to the
// googleLogin server action, which verifies it with the service client
// and returns an app session token.
export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        if (!sb) throw new Error('Google sign-in is not configured yet');
        // Give supabase-js a moment to parse the hash / exchange the code.
        let session = null;
        for (let i = 0; i < 10 && !session; i++) {
          const { data } = await sb.auth.getSession();
          session = data && data.session;
          if (!session) await new Promise((r) => setTimeout(r, 400));
        }
        if (!session) throw new Error('Google session not found — please sign in again');
        const d = await api('googleLogin', { accessToken: session.access_token });
        setSession(d.token, d.username);
        router.replace(d.needsOnboarding ? '/onboarding' : '/inbox');
      } catch (ex) {
        setError(ex.message || 'Google sign-in failed');
      }
    })();
  }, [router]);

  return (
    <main className="wrap">
      <TopBar />
      {error ? (
        <div className="card fade-up" style={{ textAlign: 'center', marginTop: 40 }}>
          <div className="serif" style={{ fontSize: 24 }}>Sign-in failed</div>
          <p className="note" style={{ marginTop: 10 }}>{error}</p>
          <button className="gold-btn" style={{ marginTop: 20 }}
            onClick={() => router.push('/')}>
            Back to home
          </button>
        </div>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" />
          <p className="note">Opening your envelope with Google…</p>
        </div>
      )}
      <Footer />
    </main>
  );
}
