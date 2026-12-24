// Shared (client + server) profile themes, prompts, templates, moods.
// Keep this file free of server-only imports.

export const MOODS = ['ভালোবাসা', 'কষ্ট', 'রাগ', 'confession', 'sorry', 'মজা', 'অন্য']; // legacy subset; use CATEGORIES

// Posh cover gradients. `premium: true` themes are locked until payments
// exist ("Premium — শীঘ্রই"); the server refuses to save them for
// non-premium users.
export const THEMES = [
  { id: 'ink-gold', name: 'Ink & Gold', css: 'linear-gradient(150deg,#241e12,#0d0c0a 60%,#3a2c10)', accent: '#c9a24b' },
  { id: 'wax-rose', name: 'Wax Rose', css: 'linear-gradient(150deg,#3d1420,#160a10 60%,#8c2f39)', accent: '#e08a96' },
  { id: 'midnight', name: 'Midnight Letter', css: 'linear-gradient(150deg,#101a33,#070b16 60%,#1d2c52)', accent: '#9db8e8' },
  { id: 'emerald', name: 'Emerald Seal', css: 'linear-gradient(150deg,#0e2a22,#071310 60%,#14532d)', accent: '#7fd8b0' },
  { id: 'plum', name: 'Plum Velvet', css: 'linear-gradient(150deg,#2b1233,#12071a 60%,#4c1d5e)', accent: '#cfa3e8' },
  { id: 'dawn', name: 'Dawn Paper', css: 'linear-gradient(150deg,#4a2c14,#1c1108 60%,#7a4a1e)', accent: '#f0c078' },
  // Premium (locked for now — monetization hook, no payment yet)
  { id: 'royal-foil', name: 'Royal Gold Foil', css: 'linear-gradient(150deg,#5c4510,#241a05 55%,#c9a24b)', accent: '#ffe9a8', premium: true },
  { id: 'aurora', name: 'Aurora Ink', css: 'linear-gradient(150deg,#0b2b3a,#12071f 55%,#14532d)', accent: '#8ff0d2', premium: true },
  { id: 'blush-silk', name: 'Blush Silk', css: 'linear-gradient(150deg,#5e2436,#241016 55%,#a8556e)', accent: '#ffc2d1', premium: true },
];
export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

export const AVATAR_COLORS = ['#c9a24b', '#8c2f39', '#1d4e5e', '#14532d', '#4c1d5e', '#7a4a1e', '#243b6b', '#5e2436'];

// Rotating prompt questions shown on the public profile. The owner picks
// one as their main prompt; the profile rotates through the rest too.
export const PROMPTS = [
  'আমাকে নিয়ে তোমার মনে কী আছে, যা মুখে বলতে পারোনি?',
  'আমার কোন জিনিসটা তোমার সবচেয়ে ভালো লাগে?',
  'আমাকে একটা সত্যি কথা বলো — নাম ছাড়াই।',
  'আমার কাছে ক্ষমা চাওয়ার কিছু আছে?',
  'আমাকে নিয়ে তোমার সবচেয়ে সুন্দর স্মৃতিটা কী?',
  'আমি বদলালে কোন জিনিসটা বদলানো উচিত?',
  'Tell me something you have never told anyone.',
];

// Letter starter lines ("templates") a sender can tap to begin.
export const TEMPLATES = [
  { label: 'ভালোবাসা', mood: 'ভালোবাসা', text: 'তুমি জানো না আমি কে। শুধু এটুকু বলি — ' },
  { label: 'Sorry', mood: 'sorry', text: 'সেদিন sorry বলতে পারিনি। আজ এই চিঠিতে বলছি — ' },
  { label: 'Confession', mood: 'confession', text: 'একটা কথা অনেকদিন ধরে বুকে চেপে রেখেছি — ' },
  { label: 'কষ্ট', mood: 'কষ্ট', text: 'তোমার একটা কথা এখনো মনে গেঁথে আছে — ' },
  { label: 'ধন্যবাদ', mood: 'অন্য', text: 'তুমি হয়তো জানোই না, কিন্তু তুমি আমার জন্য — ' },
  { label: 'মজা', mood: 'মজা', text: 'হাসতে হাসতে একটা কথা বলি — ' },
];

// Letter categories (moods) — includes the reflective categories.
export const CATEGORIES = [
  'না-বলা কথা', 'ক্ষমা চাই', 'ধন্যবাদ', 'তোমাকে মনে পড়ে', 'বিদায়',
  'নিজের কাছে চিঠি', 'ভালোবাসা', 'কষ্ট', 'রাগ', 'confession', 'sorry', 'মজা', 'অন্য',
];

// Supportive-only wall reactions. No dislike, no rating — by design.
export const REACTIONS = [
  { id: 'bujhlam', label: 'আমি বুঝি' },
  { id: 'pashe', label: 'পাশে আছি' },
  { id: 'shokto', label: 'শক্ত থেকো' },
];

// Daily prompt rotation (same prompt for everyone on a given day, BD time).
export const DAILY_PROMPTS = [
  'আজ কাকে একটা না-বলা কথা বলতে ইচ্ছে করছে?',
  'কার কাছে ক্ষমা চাইতে চাও, কিন্তু পারছ না?',
  'কে তোমার জন্য নীরবে অনেক কিছু করেছে?',
  'কাকে আজ খুব মনে পড়ছে?',
  'কোন বিদায়টা এখনো মেনে নিতে পারোনি?',
  'নিজের কাছে আজ একটা চিঠি লিখলে কী লিখতে?',
  'কোন কথাটা বুকে চেপে রেখে ক্লান্ত হয়ে গেছ?',
];
export function dailyPrompt(ts = Date.now()) {
  const bd = new Date(ts + 6 * 3600e3); // Asia/Dhaka = UTC+6
  const day = Math.floor(Date.UTC(bd.getUTCFullYear(), bd.getUTCMonth(), bd.getUTCDate()) / 86400e3);
  return DAILY_PROMPTS[((day % DAILY_PROMPTS.length) + DAILY_PROMPTS.length) % DAILY_PROMPTS.length];
}

// The trust promise — shown on the landing page and profile pages.
// No sender hints, no "reveal who sent it", ever.
export const TRUST_PROMISE =
  'কে পাঠিয়েছে, আমরা কখনো বিক্রি করব না, hint-ও দেব না। ভুয়া চিঠিও বানাব না।';
export const TRUST_PROMISE_EN =
  'We will never sell who sent it. We will never fake a letter.';
