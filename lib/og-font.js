// Bangla font for next/og images (Satori's default font has no Bengali
// glyphs). Fetches Hind Siliguri TTF from Google Fonts once per process
// and caches it; falls back to the default font if the fetch fails.
let cached = null;

export async function ogFonts() {
  if (cached) return cached;
  try {
    const css = await fetch(
      'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@500;700&display=swap',
      { headers: { 'User-Agent': 'Mozilla/5.0' } },
    ).then((r) => r.text());
    const urls = [...css.matchAll(/url\((https:[^)]+\.ttf)\)/g)].map((m) => m[1]);
    const fonts = [];
    const weights = [500, 700];
    for (let i = 0; i < Math.min(urls.length, 2); i++) {
      const data = await fetch(urls[i]).then((r) => r.arrayBuffer());
      fonts.push({ name: 'Hind Siliguri', data, weight: weights[i] || 500, style: 'normal' });
    }
    cached = fonts.length ? fonts : [];
  } catch {
    cached = [];
  }
  return cached;
}
export const ogFontFamily = (fonts) =>
  fonts && fonts.length ? 'Hind Siliguri, sans-serif' : 'sans-serif';
