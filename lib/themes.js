// Shared (client + server) profile themes, prompts, templates, moods.
// Keep this file free of server-only imports.

export const MOODS = ['Love', 'Hurt', 'Anger', 'Confession', 'Sorry', 'Fun', 'Other']; // legacy subset; use CATEGORIES

// Posh cover gradients. `premium: true` themes are locked until payments
// exist ("Premium — coming soon"); the server refuses to save them for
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
  'What do you feel about me that you could never say out loud?',
  'What do you like most about me?',
  'Tell me one true thing — without your name.',
  'Is there anything you want to apologize to me for?',
  'What is your favorite memory of me?',
  'If I could change one thing about myself, what should it be?',
  'Tell me something you have never told anyone.',
];
// Bangla display labels for PROMPTS, same order. The stored prompt value
// stays the English PROMPTS string; BN users see these in the picker.
export const PROMPTS_BN = [
  'আমাকে নিয়ে তোমার মনে কী আছে, যা মুখে বলতে পারোনি?',
  'আমার কোন জিনিসটা তোমার সবচেয়ে ভালো লাগে?',
  'আমাকে একটা সত্যি কথা বলো — নাম ছাড়াই।',
  'আমার কাছে ক্ষমা চাওয়ার কিছু আছে?',
  'আমাকে নিয়ে তোমার সবচেয়ে সুন্দর স্মৃতিটা কী?',
  'আমি বদলালে কোন জিনিসটা বদলানো উচিত?',
  'এমন একটা কথা বলো, যা কাউকে কখনো বলোনি।',
];

// Letter starter lines ("templates") a sender can tap to begin.
export const TEMPLATES = [
  { label: 'Love', labelBn: 'ভালোবাসা', mood: 'Love', text: 'You don’t know who I am. All I want to say is — ', textBn: 'তুমি জানো না আমি কে। শুধু এটুকু বলি — ' },
  { label: 'Sorry', labelBn: 'Sorry', mood: 'Sorry', text: 'I couldn’t say sorry that day. So I’m saying it in this letter — ', textBn: 'সেদিন sorry বলতে পারিনি। আজ এই চিঠিতে বলছি — ' },
  { label: 'Confession', labelBn: 'Confession', mood: 'Confession', text: 'I’ve been carrying this in my chest for a long time — ', textBn: 'একটা কথা অনেকদিন ধরে বুকে চেপে রেখেছি — ' },
  { label: 'Hurt', labelBn: 'কষ্ট', mood: 'Hurt', text: 'Something you said is still stuck in my heart — ', textBn: 'তোমার একটা কথা এখনো মনে গেঁথে আছে — ' },
  { label: 'Thank you', labelBn: 'ধন্যবাদ', mood: 'Thank you', text: 'You may not even know it, but what you did for me — ', textBn: 'তুমি হয়তো জানোই না, কিন্তু তুমি আমার জন্য — ' },
  { label: 'Fun', labelBn: 'মজা', mood: 'Fun', text: 'Here’s something that still makes me laugh — ', textBn: 'হাসতে হাসতে একটা কথা বলি — ' },
];

// Letter categories (moods) — includes the reflective categories.
export const CATEGORIES = [
  'Unsaid words', 'Apology', 'Thank you', 'Miss you', 'Goodbye',
  'Letter to myself', 'Love', 'Hurt', 'Anger', 'Confession', 'Sorry', 'Fun', 'Other',
];

// Display labels for moods/categories. Stored values stay the English
// CATEGORIES/MOODS strings above; render via t(MOOD_LABELS[m].en, .bn).
// Legacy letters may hold old Bangla mood values — fall back to the raw
// value when there is no entry here.
export const MOOD_LABELS = {
  'Unsaid words': { en: 'Unsaid words', bn: 'না-বলা কথা' },
  'Apology': { en: 'Apology', bn: 'ক্ষমা চাই' },
  'Thank you': { en: 'Thank you', bn: 'ধন্যবাদ' },
  'Miss you': { en: 'Miss you', bn: 'তোমাকে মনে পড়ে' },
  'Goodbye': { en: 'Goodbye', bn: 'বিদায়' },
  'Letter to myself': { en: 'Letter to myself', bn: 'নিজের কাছে চিঠি' },
  'Love': { en: 'Love', bn: 'ভালোবাসা' },
  'Hurt': { en: 'Hurt', bn: 'কষ্ট' },
  'Anger': { en: 'Anger', bn: 'রাগ' },
  'Confession': { en: 'Confession', bn: 'Confession' },
  'Sorry': { en: 'Sorry', bn: 'Sorry' },
  'Fun': { en: 'Fun', bn: 'মজা' },
  'Other': { en: 'Other', bn: 'অন্য' },
};

// Supportive-only wall reactions. No dislike, no rating — by design.
export const REACTIONS = [
  { id: 'bujhlam', label: 'I understand', labelBn: 'আমি বুঝি' },
  { id: 'pashe', label: 'I’m here for you', labelBn: 'পাশে আছি' },
  { id: 'shokto', label: 'Stay strong', labelBn: 'শক্ত থেকো' },
];

// Daily prompt rotation (same prompt for everyone on a given day, BD time).
// Bilingual: dailyPrompt() returns an { en, bn } object — API/UI consumers
// must render t(dp.en, dp.bn), not the object itself.
export const DAILY_PROMPTS = [
  { en: 'Who do you wish you could say the unsaid words to today?', bn: 'আজ কাকে একটা না-বলা কথা বলতে ইচ্ছে করছে?' },
  { en: 'Who do you want to apologize to, but can’t bring yourself to?', bn: 'কার কাছে ক্ষমা চাইতে চাও, কিন্তু পারছ না?' },
  { en: 'Who has quietly done so much for you?', bn: 'কে তোমার জন্য নীরবে অনেক কিছু করেছে?' },
  { en: 'Who are you missing most today?', bn: 'কাকে আজ খুব মনে পড়ছে?' },
  { en: 'Which goodbye have you still not been able to accept?', bn: 'কোন বিদায়টা এখনো মেনে নিতে পারোনি?' },
  { en: 'If you wrote a letter to yourself today, what would it say?', bn: 'নিজের কাছে আজ একটা চিঠি লিখলে কী লিখতে?' },
  { en: 'What words are you tired of holding in?', bn: 'কোন কথাটা বুকে চেপে রেখে ক্লান্ত হয়ে গেছ?' },
];
export function dailyPrompt(ts = Date.now()) {
  const bd = new Date(ts + 6 * 3600e3); // Asia/Dhaka = UTC+6
  const day = Math.floor(Date.UTC(bd.getUTCFullYear(), bd.getUTCMonth(), bd.getUTCDate()) / 86400e3);
  return DAILY_PROMPTS[((day % DAILY_PROMPTS.length) + DAILY_PROMPTS.length) % DAILY_PROMPTS.length];
}

// The trust promise — shown on the landing page and profile pages.
// No sender hints, no "reveal who sent it", ever.
export const TRUST_PROMISE =
  'We will never sell who sent it, or drop a hint. We will never fake a letter either.';
export const TRUST_PROMISE_EN =
  'We will never sell who sent it. We will never fake a letter.';
export const TRUST_PROMISE_BN =
  'কে পাঠিয়েছে, আমরা কখনো বিক্রি করব না, hint-ও দেব না। ভুয়া চিঠিও বানাব না।';
