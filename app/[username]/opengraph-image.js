import { ImageResponse } from 'next/og';
import { loadState } from '../../lib/store';
import { themeById } from '../../lib/themes';
import { ogFonts, ogFontFamily } from '../../lib/og-font';

export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Grief — say it without your name';

export default async function OgImage({ params }) {
  const username = decodeURIComponent(params.username || '').toLowerCase();
  let user = null;
  try {
    const s = await loadState();
    user = s.users.find((u) => u.username === username && !u.banned) || null;
  } catch {}
  const theme = themeById(user ? user.theme : 'ink-gold');
  const fonts = await ogFonts();
  const name = user ? user.displayName : 'Grief';
  const prompt = user
    ? (user.prompt || 'Send me an anonymous letter')
    : 'Say it without your name';

  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: 70,
        background: theme.css, color: '#f3ead8', fontFamily: ogFontFamily(fonts),
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 30, letterSpacing: 8, color: theme.accent, display: 'flex' }}>
          GRIEF.
        </div>
        <div style={{ fontSize: 76, fontWeight: 700, marginTop: 26, display: 'flex' }}>
          {name}
        </div>
        <div style={{
          fontSize: 38, marginTop: 22, lineHeight: 1.45, maxWidth: 940,
          color: 'rgba(243,234,216,.88)', display: 'flex',
        }}>
          {prompt}
        </div>
        <div style={{
          marginTop: 40, fontSize: 28, color: theme.accent,
          border: `2px solid ${theme.accent}`, borderRadius: 999,
          padding: '12px 34px', display: 'flex',
        }}>
          💌 Send an anonymous letter{user ? ` · /${user.username}` : ''}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
