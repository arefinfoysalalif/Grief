import './globals.css';
import SwRegister from './sw-register';
import { InstallBanner } from './ui';

const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://grief.vercel.app';

export const metadata = {
  metadataBase: new URL(site),
  title: 'Grief — নাম ছাড়া মনের কথা',
  description:
    'তোমার link share করো, নাম ছাড়া চিঠি পাও। Anonymous letters, beautifully sealed. কে পাঠিয়েছে আমরা কখনো বিক্রি করব না, ভুয়া চিঠিও বানাব না।',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Grief', statusBarStyle: 'black-translucent' },
  openGraph: {
    title: 'Grief — নাম ছাড়া মনের কথা',
    description: 'Say it without your name. তোমার link share করো, নাম ছাড়া চিঠি পাও।',
    type: 'website',
    siteName: 'Grief',
  },
  twitter: { card: 'summary_large_image', title: 'Grief — নাম ছাড়া মনের কথা' },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0d0c0a' };

// Set saved theme before first paint (dark ink default, light cream optional).
const themeScript = `try{if(localStorage.getItem('grief-theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Hind+Siliguri:wght@400;500;600;700&family=Caveat:wght@500;600&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <InstallBanner />
        <SwRegister />
      </body>
    </html>
  );
}
