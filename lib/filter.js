// Safety filter for anonymous letters (Bangla + English + Roman Bangla).
//
// 1. Toxicity scoring: weighted word lists + normalization (leetspeak,
//    spacing tricks like "f u c k", punctuation) -> score.
//      score >= REJECT_AT -> rejected with a gentle message
//      score >= FLAG_AT   -> delivered but flagged; owner sees a warning
//                            badge before opening
// 2. Contact-info blocking: phone / bKash / Nagad numbers, emails, social
//    handles and links are rejected — anonymous means anonymous, and
//    contact details in letters are how harassment/scam starts.
// 3. Self-harm detection: supportive interstitial (Kaan Pete Roi +
//    999), letter still delivered privately to the owner but never
//    publishable to the public wall.
// 4. Per-user custom blocked words.
// Owners also have report + block; reports go to the admin queue.

export const REJECT_AT = 10;
export const FLAG_AT = 4;

const SEVERE = [
  'fuck', 'fucker', 'motherfucker', 'bitch', 'whore', 'slut', 'rape',
  'kill yourself', 'kys', 'nigger', 'faggot', 'dick pic', 'send nudes',
  'porn', 'khanki', 'khankir', 'magi', 'bessha', 'chudi', 'choda',
  'bokachoda', 'madarchod', 'nangta', 'putki', 'baler', 'chod',
  'খানকি', 'মাগি', 'বেশ্যা', 'চুদি', 'চোদ', 'বালের', 'নাংটা', 'ধোন',
  'বোকাচোদা', 'মাদারচোদ', 'খুন করব', 'মেরে ফেলব', 'আত্মহত্যা কর',
];
const HOSTILE = [
  'hate you', 'i hate', 'stupid', 'idiot', 'loser', 'ugly', 'shut up',
  'kill you', 'blackmail', 'expose you', 'leak your',
  'ghrina kori', 'toke dekhbo', 'mere felbo', 'khun korbo',
  'ঘৃণা করি', 'তোকে দেখব', 'মেরে ফেল', 'খুন', 'হুমকি', 'বাজে মানুষ',
  'জঘন্য', 'নোংরা', 'হারামি', 'শয়তান',
];
const MILD = [
  'worst', 'annoying', 'boring', 'fake', 'selfish', 'rude',
  'kharap', 'baje', 'খারাপ', 'বাজে', 'বিরক্ত', 'রাগ হয়',
  'কষ্ট দিয়েছ', 'ভালো না',
];

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => LEET[c] || c)
    .replace(/[^a-z0-9\u0980-\u09FF ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const squash = (s) => norm(s).replace(/ /g, '');

function matchedWords(text, squashed, words) {
  const matched = [];
  for (const w of words) {
    const nw = norm(w);
    if (!nw) continue;
    if (nw.length <= 3 && /^[a-z]+$/.test(nw)) {
      if ((' ' + text + ' ').includes(' ' + nw + ' ')) matched.push(nw);
    } else if (text.includes(nw) || squashed.includes(nw.replace(/ /g, ''))) {
      matched.push(nw);
    }
  }
  return matched;
}

export function toxicityScore(text) {
  const t = norm(text);
  const sq = squash(text);
  const severe = matchedWords(t, sq, SEVERE).length;
  const hostileWords = matchedWords(t, sq, HOSTILE);
  const hostile = hostileWords.length;
  // Don't double-count a mild word already inside a matched hostile
  // phrase ("বাজে" inside "বাজে মানুষ").
  const mild = matchedWords(t, sq, MILD)
    .filter((w) => !hostileWords.some((h) => h.includes(w))).length;
  const score = severe * 10 + hostile * 4 + mild * 2;
  return {
    score,
    level: score >= REJECT_AT ? 'reject' : score >= FLAG_AT ? 'flag' : 'ok',
    severe, hostile, mild,
  };
}

export function containsBlocked(text) {
  return toxicityScore(text).level === 'reject';
}

// --- Contact info: phone/bKash/Nagad, email, handles, links -------------
const BN_DIGITS = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
export function findContactInfo(text) {
  const raw = String(text || '');
  const ascii = raw.replace(/[০-৯]/g, (c) => BN_DIGITS[c]);
  // BD mobile: 01[3-9] + 8 digits, with optional +880 / spaces / dashes.
  const digitsOnly = ascii.replace(/[\s\-().]/g, '');
  if (/(?:\+?880|0)1[3-9]\d{8}/.test(digitsOnly)) return 'phone';
  // Any long digit run (bKash/Nagad/personal numbers, spaced-out digits).
  if (/\d{9,}/.test(digitsOnly)) return 'number';
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(ascii)) return 'email';
  if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|me|xyz|bd|info|link|site)\b/i.test(ascii)) return 'link';
  // Social handles / messenger invites: @handle, fb/insta/imo/whatsapp + name
  if (/(^|\s)@[a-z0-9_.]{3,}/i.test(ascii)) return 'handle';
  if (/\b(facebook|instagram|insta|whatsapp|telegram|imo|messenger|bkash|nagad)\b[^.\n]{0,24}\b(id|number|no|num|account|profile|search|add|message|inbox)\b/i.test(ascii)) return 'handle';
  if (/(বিকাশ|নগদ|হোয়াটসঅ্যাপ|মেসেঞ্জার|ফেসবুক|ইনস্টাগ্রাম)/.test(raw) && /\d/.test(ascii)) return 'number';
  return null;
}

// --- Self-harm signals ---------------------------------------------------
const SELF_HARM = [
  'আত্মহত্যা', 'নিজেকে শেষ', 'মরে যেতে চাই', 'বেঁচে থাকতে চাই না',
  'জীবন শেষ করে', 'suicide', 'kill myself', 'end my life',
  'want to die', 'wanna die', 'no reason to live', 'self harm',
  'morte chai', 'beche thakte chai na', 'nijeke shesh',
];
export function hasSelfHarmSignal(text) {
  const t = norm(text);
  const sq = squash(text);
  return SELF_HARM.some((w) => {
    const nw = norm(w);
    return t.includes(nw) || sq.includes(nw.replace(/ /g, ''));
  });
}

// --- Per-user custom blocked words ---------------------------------------
export function matchesCustomWords(text, words) {
  if (!Array.isArray(words) || !words.length) return false;
  const t = norm(text);
  const sq = squash(text);
  return words.some((w) => {
    const nw = norm(w);
    return nw.length >= 2 && (t.includes(nw) || sq.includes(nw.replace(/ /g, '')));
  });
}
