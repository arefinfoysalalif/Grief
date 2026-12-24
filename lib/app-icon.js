import { ImageResponse } from 'next/og';

// Gold sealed envelope on deep charcoal — generated, no PNG files in repo.
export function appIcon(size, maskable = false) {
  const glyph = Math.round(size * (maskable ? 0.52 : 0.64));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect x="6" y="24" width="88" height="56" rx="6" fill="none" stroke="#c9a24b" stroke-width="5"/>
    <path d="M8 28 L50 58 L92 28" fill="none" stroke="#c9a24b" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="50" cy="56" r="9" fill="#8c2f39"/>
    <circle cx="50" cy="56" r="9" fill="none" stroke="#e8cf8f" stroke-width="2"/>
  </svg>`;
  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#0d0c0a', borderRadius: maskable ? 0 : size * 0.22,
      }}>
        <img width={glyph} height={glyph} src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} />
      </div>
    ),
    { width: size, height: size },
  );
}
