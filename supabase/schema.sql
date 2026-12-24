-- Grief — run this whole file once in Supabase SQL Editor.
--
-- App state is one JSON document (id=1): users, letters, reports,
-- sessions, push subscriptions, VAPID keys, rate limits. It is written
-- only by the server with the service-role key. RLS is on with no
-- policies, so the anon/publishable key can read/write nothing — the
-- anon key is only used in the browser to start Google OAuth.
create table if not exists public.app_state (
  id int primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.app_state_backups (
  id bigint generated always as identity primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.app_state enable row level security;
alter table public.app_state_backups enable row level security;

-- Google sign-in uses Supabase Auth (no extra tables needed — auth.users
-- is managed by Supabase). Setup:
--   1. Google Cloud Console -> APIs & Services -> Credentials ->
--      Create OAuth client ID (Web application).
--      Authorized redirect URI:
--        https://<your-project-ref>.supabase.co/auth/v1/callback
--   2. Supabase Dashboard -> Authentication -> Providers -> Google:
--      enable, paste the Google Client ID + Client Secret.
--   3. Supabase Dashboard -> Authentication -> URL Configuration:
--      Site URL = https://<your-domain>
--      Redirect URLs add:
--        https://<your-domain>/auth/callback
--        http://localhost:3000/auth/callback   (for local dev)
