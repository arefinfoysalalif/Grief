import { loadState } from '../../lib/store';
import ProfileClient from './profile-client';

export const dynamic = 'force-dynamic';

async function findProfile(username) {
  try {
    const s = await loadState();
    return s.users.find(
      (u) => u.username === String(username || '').toLowerCase() && !u.banned,
    ) || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const username = decodeURIComponent(params.username || '').toLowerCase();
  const user = await findProfile(username);
  if (!user) {
    return {
      title: 'Grief — say it without your name',
      description: 'Say it without your name.',
    };
  }
  const title = `Send ${user.displayName} an anonymous letter 💌`;
  const description = user.prompt
    || user.bio
    || 'Say the words you could never say out loud — without your name.';
  return {
    title,
    description,
    openGraph: { title, description, type: 'profile', siteName: 'Grief' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default function ProfilePage({ params }) {
  const username = decodeURIComponent(params.username || '').toLowerCase();
  return <ProfileClient username={username} />;
}
