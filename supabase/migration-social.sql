-- Grief social + password-auth update (2026-12-25)
--
-- No destructive migration is required: Grief stores its application
-- state (users incl. scrypt password hashes + Google identity, letters,
-- friendships, chat messages, reports, sessions, push subscriptions) as
-- one JSON document in public.app_state, written only by the server with
-- the service-role key. New fields (friendships, messages, passwordHash)
-- are added automatically by the app; existing rows keep working.
--
-- Run this file once in the Supabase SQL Editor to make sure the tables
-- and row-level security from schema.sql are in place:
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
-- No policies on purpose: anon/authenticated keys can read/write nothing.
-- Google sign-in uses Supabase Auth; username+password accounts are
-- verified server-side against scrypt hashes inside app_state.
