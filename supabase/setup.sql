-- =====================================================================
--  50 Years of Kishore Kumar — Supabase setup
--  Paste this whole file into Supabase → SQL Editor → New query → Run.
--  Safe to run more than once.
-- =====================================================================

-- 1) Messages table ----------------------------------------------------
create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  relation    text check (relation is null or char_length(relation) <= 80),
  message     text check (message is null or char_length(message) <= 5000),
  -- [{ "full": "<id>/photo-1.jpg", "thumb": "<id>/photo-1-thumb.jpg", "w": 640, "h": 480 }, ...]
  photos      jsonb not null default '[]'::jsonb
              check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 200),
  voice_path  text check (voice_path is null or char_length(voice_path) <= 200),
  -- every message must contain something
  check (message is not null or jsonb_array_length(photos) > 0 or voice_path is not null)
);

create index if not exists messages_created_at_idx on public.messages (created_at desc);

-- 2) Who can do what (no login: anyone with the link can read and add) --
alter table public.messages enable row level security;

drop policy if exists "Anyone can read messages" on public.messages;
create policy "Anyone can read messages"
  on public.messages for select to anon, authenticated using (true);

drop policy if exists "Anyone can add a message" on public.messages;
create policy "Anyone can add a message"
  on public.messages for insert to anon, authenticated with check (true);

-- Visitors may only fill these columns (they can't fake created_at),
-- and there are no update/delete grants: only you can edit or remove
-- messages, from the Supabase dashboard.
revoke all on public.messages from anon, authenticated;
grant select on public.messages to anon, authenticated;
grant insert (id, name, relation, message, photos, voice_path) on public.messages to anon, authenticated;

-- 3) Storage bucket for photos and voice messages ----------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tribute', 'tribute', true,
  15728640, -- 15 MB per file (photos are compressed to ~300 KB before upload anyway)
  array['image/jpeg', 'image/png', 'image/webp',
        'audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/aac']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can upload tribute files" on storage.objects;
create policy "Anyone can upload tribute files"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'tribute');

-- Files in a public bucket are already readable by URL; this lets the
-- upload call confirm its own file. Still no update or delete for visitors.
drop policy if exists "Anyone can view tribute files" on storage.objects;
create policy "Anyone can view tribute files"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'tribute');
