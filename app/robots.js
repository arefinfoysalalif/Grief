export default function robots() {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://grief.vercel.app';
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/inbox', '/settings', '/onboarding', '/auth/', '/api/'],
      },
    ],
    sitemap: site + '/sitemap.xml',
  };
}
