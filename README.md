# Grief — নাম ছাড়া মনের কথা

Anonymous letters, beautifully sealed. তুমি নিজের link বানাও
(`grief.vercel.app/tomar-username`), story/bio-তে share করো, বন্ধুরা
নাম ছাড়া চিঠি পাঠায়, তুমি খাম খুলে পড়ো, reply দাও, চাইলে wall-এ publish করো।

**প্রতিশ্রুতি: কে পাঠিয়েছে, আমরা কখনো বিক্রি করব না, hint-ও দেব না।
ভুয়া চিঠিও বানাব না।** We will never sell who sent it. We will never fake a letter.

## Features

- **/** — landing: trust promise, আজকের প্রশ্ন (daily prompt), how it works,
  wall preview, safety, premium teaser, FAQ
- **Auth** — Google sign-in (Supabase Auth OAuth) + username/PIN fallback;
  onboarding: username, নাম, bio, ছবি (compressed ≤200KB) বা initial avatar +
  রঙ, cover theme, নিজের প্রশ্ন; 16+ age gate
- **/[username]** — public profile: cover/theme, avatar, bio, rotating prompt,
  mood/category chips (না-বলা কথা, ক্ষমা চাই, ধন্যবাদ, তোমাকে মনে পড়ে, বিদায়,
  নিজের কাছে চিঠি…), letter templates, চিঠির সংখ্যা, প্রকাশিত চিঠি,
  report profile, per-profile OG image; honeypot + min-time captcha-lite
- **/inbox** — sealed envelopes + open animation, reply, wall publish (opt-in),
  favourite/pin, archive, delete, report, block sender, search, mood/status
  filter, sort, unread badge, stats (আজ/সপ্তাহ/মোট, mood bar chart, শেষ ৭ দিন),
  link copy/share, QR code, story share card download/share
- **/wall** — "আজকের চিঠি": শুধু owner-দের publish করা চিঠি+reply, mood filter,
  trending moods, supportive reactions only (আমি বুঝি / পাশে আছি / শক্ত থেকো —
  no dislike/rating), report
- **/settings** — profile edit, push/email notification prefs, pause inbox,
  private mode, নিজের blocked words, link/username rotate, PIN change/set,
  data export (JSON), account delete
- **/admin** — hidden, code login: stats, user list (ban/unban/delete),
  letters (search/delete), reports queue (resolve / unpublish / delete letter /
  ban sender fingerprint / ban profile)
- **/privacy, /terms** — Bangla + English; anonymous honesty
- **Share card** `/api/card/[letterId]` (1080×1350 PNG via next/og),
  **QR** `/api/qr/[username]`, sitemap.xml, robots.txt, PWA + install banner,
  dark ink / light cream theme toggle

## Safety

- Toxicity scoring (Bangla/English/Roman, leetspeak + spacing normalization):
  বেশি হলে reject, মাঝারি হলে owner warning badge-সহ delivered
- চিঠিতে ফোন/bKash/Nagad নম্বর, email, link, social handle — reject
- Self-harm ইঙ্গিত → supportive interstitial (Kaan Pete Roi 09612-119911,
  বিকেল ৩টা–রাত ৩টা; জরুরিতে 999), চিঠি wall-এ publish করা যায় না
- Rate limit: per sender, per sender→recipient, per recipient
- প্রেরকের পরিচয় কখনো store/show হয় না — শুধু hashed fingerprint
  block/rate-limit-এর জন্য; কোনো sender hint/reveal নেই, কখনো থাকবেও না
- PIN salted hash, login/admin lockout, report queue + admin moderation
- Age gate 16+ (signup/onboarding checkbox)। **Note:** anonymous messaging-এর
  ঝুঁকি বিবেচনায় launch-এর আগে 18+ করার কথা ভাবা উচিত — সেটা product decision,
  code-এ checkbox text বদলালেই হবে।

## Notifications

- **Web Push**: VAPID keys auto-generated ও state-এ persisted (env লাগে না);
  Settings থেকে device-এ চালু করো। Notification-এ চিঠির লেখা যায় না।
- **Email**: `RESEND_API_KEY` env থাকলে নতুন চিঠিতে email (Resend API);
  না থাকলে silently skip। Google user-দের email-এ যায়।

## Monetization (hooks only, payment নেই)

- Premium themes/badges "Premium — শীঘ্রই" locked; cosmetic pack ৳49–99,
  Grief Plus ৳99–149/মাস placeholder
- ভবিষ্যতে bKash/Nagad দিয়ে payment নেওয়ার পরিকল্পনা (BD audience)
- **Safety বা প্রেরকের পরিচয়ের জন্য কখনো টাকা নেওয়া হবে না** — শুধু সাজসজ্জা
- Ads placeholder: `NEXT_PUBLIC_ADS=1` দিলে slot দেখায়, default off

## Setup (GitHub + Supabase + Vercel, সব free)

1. **Supabase**: নতুন project বানাও (region: Asia Pacific / Singapore)।
   SQL Editor-এ `supabase/schema.sql`-এর পুরোটা paste করে Run করো।
   Settings → API থেকে **Project URL**, **anon/publishable key** আর
   **service_role / secret key** নাও। Service key কাউকে দিও না, chat-এও না।
2. **Google OAuth**:
   - Google Cloud Console → APIs & Services → Credentials → Create OAuth
     client ID (Web application)। Authorized redirect URI:
     `https://<project-ref>.supabase.co/auth/v1/callback`
   - Supabase → Authentication → Providers → Google: enable করে
     Client ID + Client Secret বসাও।
   - Supabase → Authentication → URL Configuration: Site URL =
     `https://<your-domain>`, Redirect URLs-এ যোগ করো
     `https://<your-domain>/auth/callback` (local dev-এর জন্য
     `http://localhost:3000/auth/callback`)।
3. **GitHub**: এই code private repo-তে push করো।
4. **Vercel**: repo import করো (Next.js auto-detect), Environment Variables
   (Production + Preview):
   - `NEXT_PUBLIC_SUPABASE_URL` = Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon/publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role / secret key
   - `ADMIN_CODE` = লম্বা random code (/admin-এর জন্য)
   - optional: `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `RESEND_FROM`,
     `NEXT_PUBLIC_ADS`
5. **Deploy**। তারপর নিজের link বানিয়ে share করো।

## Demo mode

Env না থাকলে app **demo mode**-এ চলে (in-memory, restart-এ reset,
screen-এ "Demo mode" badge)। Preview-এর জন্য seeded data থাকে:

- demo login: username `demo`, PIN `1234` (profile, theme, নানা mood-এর চিঠি,
  reply, favourite, প্রকাশিত wall letter, flagged letter সহ)
- আরেকজন demo user `rafi` (PIN `1234`), wall-এ তারও প্রকাশিত চিঠি আছে
- demo admin: `/admin`, code `demo-admin` (শুধু demo mode-এ ও `ADMIN_CODE`
  env না থাকলেই; production-এ অবশ্যই `ADMIN_CODE` set করো)

Demo mode-কে permanent ভেবো না — আসল launch-এর আগে Supabase connect করো।

## Notes

- State একটা JSON document (`app_state` table, id=1), server-side
  service-role দিয়ে লেখা হয়; RLS on, কোনো policy নেই — anon key শুধু
  Google OAuth শুরু করতে পারে, data পড়তে পারে না।
- বড় হলে: Supabase free 500MB-তে লক্ষ লক্ষ চিঠি ধরবে (শুধু text)।
  Viral হলে Supabase Pro ($25/mo) বা আলাদা table-এ migrate করা যাবে।
  Avatar ছবি state-এ data URL (≤200KB) — অনেক user হলে Supabase Storage-এ
  সরানো উচিত।
- PWA: phone-এ install করা যায় (manifest + generated icon + push)।
