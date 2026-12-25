# Grief — Say it without your name

Anonymous letters, beautifully sealed. Create your own link
(`grief-one.vercel.app/your-username`), share it in your story or bio,
and friends send you letters without their names. Open the envelope,
reply, and publish to the wall if you choose. Grief is international
and bilingual: the interface toggles between English and Bangla
(BN/EN), and beyond anonymous letters you can add friends, follow
people, chat, and browse a feed of published letters.

**Our promise: we will never sell who sent a letter, offer sender
hints, or fake a letter.**

## Features

- **Landing** — trust promise, daily prompt, how it works, wall
  preview, safety, premium teaser, FAQ
- **BN/EN language toggle** — full English and Bangla interface
- **Auth** — sign up with name + username + password (passwords stored
  only as a salted hash, never in plain text), sign in with
  username + password, or sign in with Google (Supabase Auth OAuth).
  Onboarding: username, name, bio, photo (compressed ≤200KB) or
  initial avatar + colour, cover theme, your own prompt; 16+ age gate
- **Public profile** `/[username]` — cover/theme, avatar, bio,
  rotating prompt, mood/category chips, letter templates, letter
  count, published letters, add friend / follow, start a chat,
  report profile, per-profile OG image; honeypot + min-time
  captcha-lite for anonymous senders
- **Inbox** — sealed envelopes + open animation, reply, wall publish
  (opt-in), favourite/pin, archive, delete, report, block sender,
  search, mood/status filter, sort, unread badge, stats (today/week/
  total, mood chart, last 7 days), link copy/share, QR code, story
  share card download/share
- **Friends & follow** — friend requests, friends list, following/
  followers, people discovery
- **Chat / messaging** — direct messages with friends, stored so both
  sides keep the conversation history; block/report from chat
- **Feed / activity** — published letters and activity from people
  you follow, plus the public wall of owner-published letter + reply
  pairs with mood filter, trending moods, and supportive reactions
  only (no dislike/rating)
- **Settings** — profile edit, push/email notification preferences,
  pause inbox, private mode, your own blocked words, link/username
  rotate, password change, data export (JSON), account delete
- **Admin** — hidden panel with code login: stats, user list
  (ban/unban/delete), letters (search/delete), reports queue
  (resolve / unpublish / delete letter / ban sender fingerprint /
  ban profile)
- **Privacy & terms** — bilingual (English + Bangla); anonymous
  honesty, social-data disclosure
- **Share card** `/api/card/[letterId]` (1080×1350 PNG via next/og),
  **QR** `/api/qr/[username]`, sitemap.xml, robots.txt, PWA +
  install banner, dark ink / light cream theme toggle

## Safety

- Toxicity scoring (multilingual — English plus Bangla/Roman
  transliteration lists, leetspeak + spacing normalization): high
  scores are rejected, medium scores are delivered with a warning
  badge for the owner
- Contact or payment details in anonymous letters (phone or payment
  numbers, email, links, social handles) are rejected
- Self-harm signals → supportive interstitial with international
  resources (findahelpline.org; Kaan Pete Roi 09612-119911, 3pm–3am,
  for Bangladesh; local emergency number in immediate danger), and
  such letters cannot be published to the wall or feed
- Rate limits: per sender, per sender→recipient, per recipient
- A letter sender's identity is never stored or shown — only a
  hashed fingerprint for blocking/rate-limiting; there is no sender
  hint or reveal, and there never will be. Friends, chat, and feed
  activity are tied to usernames and are not anonymous
- Passwords stored only as salted hashes; login/admin lockout;
  report queue + admin moderation
- Age gate 16+ (signup/onboarding checkbox). **Note:** given the
  risks of anonymous messaging, consider raising this to 18+ before
  launch — that is a product decision and only needs the checkbox
  text changed in code

## Notifications

- **Web Push**: VAPID keys are auto-generated and persisted in app
  state (no env vars needed); enable per device in Settings.
  Notifications never contain letter text
- **Email**: with `RESEND_API_KEY` set, a "new letter" email is sent
  via the Resend API; without it, email is silently skipped

## Monetization (hooks only, no payments yet)

- Premium themes/badges shown as locked ("Premium — coming soon");
  placeholder pricing in USD: cosmetic pack $1.99–$3.99, Grief Plus
  $2.99–$4.99/month
- Payments, when added, will use an international payment provider
- **Safety and sender identity will never be sold** — premium is
  cosmetic only
- Ads placeholder: set `NEXT_PUBLIC_ADS=1` to show the slot; off by
  default

## Setup (GitHub + Supabase + Vercel, all free tiers)

1. **Supabase**: create a new project (region: Asia Pacific /
   Singapore). In the SQL Editor, paste the whole of
   `supabase/schema.sql` and run it. From Settings → API, take the
   **Project URL**, **anon/publishable key**, and
   **service_role / secret key**. Never share the service key with
   anyone, including in chat.
2. **Google OAuth**:
   - Google Cloud Console → APIs & Services → Credentials → Create
     credentials → OAuth client ID (Web application). Under
     **Authorized redirect URIs**, add the Supabase callback:
     `https://<project-ref>.supabase.co/auth/v1/callback`
     (use your Supabase project ref). Copy the Client ID and
     Client Secret.
   - Supabase → Authentication → Providers → **Google**: enable it
     and paste the Client ID + Client Secret.
   - Supabase → Authentication → URL Configuration: set **Site URL**
     to `https://grief-one.vercel.app`, and add
     `https://grief-one.vercel.app/auth/callback` to **Redirect
     URLs** (add `http://localhost:3000/auth/callback` too for
     local development).
   - Username + password sign-up/sign-in works without Google;
     Google is an additional sign-in option.
3. **GitHub**: push this code to a private repository.
4. **Vercel**: import the repo (Next.js is auto-detected) and set
   Environment Variables (Production + Preview):
   - `NEXT_PUBLIC_SUPABASE_URL` = Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon/publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role / secret key
   - `ADMIN_CODE` = a long random code (for the hidden `/admin`)
   - optional: `NEXT_PUBLIC_SITE_URL=https://grief-one.vercel.app`,
     `RESEND_API_KEY`, `RESEND_FROM`, `NEXT_PUBLIC_ADS`
5. **Deploy**, then create your link and share it.

## Demo mode

Without env vars the app runs in **demo mode** (in-memory, resets on
restart, with a "Demo mode" badge on screen). Seeded demo profiles
and letters are viewable for preview. Demo data is not permanent —
connect Supabase (step 1 above) before real launch so accounts,
letters, friends, and chats persist, and configure Google OAuth
(step 2) if you want Google sign-in. Always set `ADMIN_CODE` in
production.

## Notes

- State is a single JSON document (`app_state` table, id=1) written
  server-side with the service-role key; RLS is on with no policies,
  so the anon key can only start Google OAuth and cannot read data.
- At scale: Supabase's free 500MB holds millions of text letters,
  chat messages included. If it goes viral, move to Supabase Pro
  ($25/mo) or migrate to separate tables. Avatar photos are data
  URLs in state (≤200KB) — move them to Supabase Storage when there
  are many users.
- PWA: installable on phones (manifest + generated icon + push).
