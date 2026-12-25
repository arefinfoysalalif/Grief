import { ImageResponse } from 'next/og';
import { loadState } from '../../../../lib/store';
import { themeById } from '../../../../lib/themes';
import { ogFonts, ogFontFamily } from '../../../../lib/og-font';

export const dynamic = 'force-dynamic';

// Story-size share card (1080x1350): letter + reply + branding + profile
// link. Letter ids are unguessable and only ever shown to the owner (and
// on the wall when published), so possessing the card link is the access.
export async function GET(req, { params }) {
  const s = await loadState();
  const letter = s.letters.find((l) => l.id === params.letterId);
  if (!letter) return new Response('Not found', { status: 404 });
  const owner = s.users.find((u) => u.username === letter.to);
  const theme = themeById(owner ? owner.theme : 'ink-gold');
  const fonts = await ogFonts();
  const family = ogFontFamily(fonts);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin)
    .replace(/^https?:\/\//, '');

  const body = letter.body.length > 420 ? letter.body.slice(0, 420) + '…' : letter.body;
  const reply = letter.reply
    ? (letter.reply.length > 220 ? letter.reply.slice(0, 220) + '…' : letter.reply)
    : '';

  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
        background: theme.css, color: '#f3ead8', fontFamily: family,
        padding: '72px 76px',
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div style={{ fontSize: 34, letterSpacing: 8, color: theme.accent, display: 'flex' }}>
            GRIEF.
          </div>
          <div style={{
            fontSize: 26, color: theme.accent, border: `2px solid ${theme.accent}`,
            borderRadius: 999, padding: '8px 26px', display: 'flex',
          }}>
            {letter.mood}
          </div>
        </div>

        <div style={{
          marginTop: 64, background: '#f7efdc', color: '#2b2118',
          borderRadius: 18, padding: '56px 52px', display: 'flex',
          flexDirection: 'column', boxShadow: '0 30px 80px rgba(0,0,0,.5)',
        }}>
          <div style={{ fontSize: 30, color: '#8c2f39', display: 'flex' }}>
            💌 An anonymous letter
          </div>
          <div style={{
            fontSize: body.length > 200 ? 40 : 48, lineHeight: 1.55,
            marginTop: 28, display: 'flex',
          }}>
            {body}
          </div>
          <div style={{
            fontSize: 27, color: '#7a6a4d', marginTop: 34, display: 'flex',
          }}>
            — sender unknown
          </div>
        </div>

        {reply ? (
          <div style={{
            marginTop: 40, borderLeft: `6px solid ${theme.accent}`,
            padding: '10px 0 10px 34px', display: 'flex', flexDirection: 'column',
          }}>
            <div style={{ fontSize: 28, color: theme.accent, display: 'flex' }}>
              {owner ? owner.displayName : 'Reply'}:
            </div>
            <div style={{ fontSize: 38, lineHeight: 1.5, marginTop: 12, display: 'flex' }}>
              {reply}
            </div>
          </div>
        ) : null}

        <div style={{
          marginTop: 'auto', display: 'flex', flexDirection: 'column',
          alignItems: 'center', textAlign: 'center',
        }}>
          <div style={{ fontSize: 34, display: 'flex' }}>
            Send an anonymous letter too
          </div>
          <div style={{
            fontSize: 36, fontWeight: 700, color: theme.accent,
            marginTop: 14, display: 'flex',
          }}>
            {site}/{letter.to}
          </div>
          <div style={{
            fontSize: 24, color: 'rgba(243,234,216,.65)', marginTop: 18, display: 'flex',
          }}>
            Say it without your name · no one will know who sent it
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts },
  );
}
