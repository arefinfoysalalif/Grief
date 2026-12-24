import QRCode from 'qrcode';

export const dynamic = 'force-dynamic';

// Profile QR code (PNG), generated server-side with the `qrcode` package.
export async function GET(req, { params }) {
  const username = decodeURIComponent(params.username || '').toLowerCase();
  if (!/^[a-z][a-z0-9_.]{2,19}$/.test(username)) {
    return new Response('Bad username', { status: 400 });
  }
  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  const png = await QRCode.toBuffer(`${site}/${username}`, {
    type: 'png',
    width: 512,
    margin: 2,
    color: { dark: '#17130c', light: '#ffffff' },
  });
  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
      'Content-Disposition': `inline; filename="grief-${username}-qr.png"`,
    },
  });
}
