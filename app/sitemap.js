import { loadState } from '../lib/store';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://grief.vercel.app';
  const base = [
    { url: site + '/', changeFrequency: 'daily', priority: 1 },
    { url: site + '/wall', changeFrequency: 'hourly', priority: 0.8 },
    { url: site + '/privacy', changeFrequency: 'monthly', priority: 0.3 },
    { url: site + '/terms', changeFrequency: 'monthly', priority: 0.3 },
  ];
  try {
    const s = await loadState();
    const profiles = s.users
      .filter((u) => u.username && !u.banned && !u.privateMode)
      .map((u) => ({
        url: `${site}/${u.username}`,
        changeFrequency: 'weekly',
        priority: 0.6,
      }));
    return [...base, ...profiles];
  } catch {
    return base;
  }
}
