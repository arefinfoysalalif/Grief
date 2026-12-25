'use client';
import { createClient } from '@supabase/supabase-js';

export async function api(action, payload = {}) {
  const res = await fetch('/api/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Network error' }));
  if (!data.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

export { MOODS, CATEGORIES } from './themes';

export function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' hr ago';
  if (s < 86400 * 30) return Math.floor(s / 86400) + ' days ago';
  return new Date(ts).toLocaleDateString('en-US');
}

// --- session helpers ------------------------------------------------------
export const getToken = () =>
  typeof window !== 'undefined' ? localStorage.getItem('grief-token') : null;
export function setSession(token, username) {
  localStorage.setItem('grief-token', token);
  if (username) localStorage.setItem('grief-username', username);
}
export function clearSession() {
  localStorage.removeItem('grief-token');
  localStorage.removeItem('grief-username');
}

// --- Google sign-in via Supabase Auth ------------------------------------
// Needs NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY. The anon
// key can read/write nothing in app_state (RLS, no policies) — it only
// starts the OAuth flow. /auth/callback exchanges the session for an app
// token via the googleLogin server action.
export const googleConfigured = () =>
  !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export function supabaseBrowser() {
  if (!googleConfigured()) return null;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export async function signInWithGoogle() {
  const sb = supabaseBrowser();
  if (!sb) throw new Error('Google sign-in is not configured yet — please check back soon');
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + '/auth/callback' },
  });
  if (error) throw new Error(error.message);
}

// --- avatar upload: compress to a small data URL (<= ~200KB) -------------
export function compressImage(file, maxPx = 256, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      let q = quality;
      let out = canvas.toDataURL('image/jpeg', q);
      while (out.length > 200 * 1024 && q > 0.4) {
        q -= 0.12;
        out = canvas.toDataURL('image/jpeg', q);
      }
      resolve(out);
    };
    img.onerror = reject;
    img.src = url;
  });
}

// --- share helpers ---------------------------------------------------------
export async function shareOrCopy({ title, text, url }) {
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return 'shared'; } catch {}
  }
  try { await navigator.clipboard.writeText(url); return 'copied'; } catch { return 'failed'; }
}

export async function shareCardImage(letterId, profileUrl) {
  const cardUrl = window.location.origin + '/api/card/' + letterId;
  try {
    const blob = await fetch(cardUrl).then((r) => r.blob());
    const file = new File([blob], 'grief-letter.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: 'Grief — Say it without your name',
        text: 'Send me an anonymous letter: ' + profileUrl,
      });
      return 'shared';
    }
  } catch {}
  return shareOrCopy({ title: 'Grief', text: 'Anonymous letter', url: cardUrl });
}

export function downloadUrl(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
