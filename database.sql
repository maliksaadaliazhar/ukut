-- Database Structure for UKut Application

-- 0. Setup Extensions
create extension if not exists "uuid-ossp";

-- 1. Profiles Table
create table public.profiles (
  id uuid not null primary key references auth.users on delete cascade,
  username text unique,
  avatar_url text,
  created_at timestamp with time zone not null default timezone('utc'::text, now())
);

-- 2. Videos Table
create table public.videos (
  id uuid not null primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users,
  title text not null,
  url text not null,
  source text not null,
  progress_seconds integer default 0,
  duration_seconds integer default 0,
  is_completed boolean default false,
  last_watched_at timestamp with time zone,
  created_at timestamp with time zone not null default timezone('utc'::text, now())
);

-- 3. Playlists Table
create table public.playlists (
  id uuid not null primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users,
  title text not null,
  description text,
  is_public boolean default false,
  created_at timestamp with time zone not null default timezone('utc'::text, now())
);

-- 4. Playlist Videos (Linking Table)
create table public.playlist_videos (
  id uuid not null primary key default uuid_generate_v4(),
  playlist_id uuid not null references public.playlists on delete cascade,
  video_id uuid not null references public.videos on delete cascade,
  position integer not null default 0,
  added_at timestamp with time zone not null default timezone('utc'::text, now()),
  constraint playlist_videos_unique_video unique (playlist_id, video_id)
);

-- 5. User Playlist Progress Tracking Table
create table public.user_playlist_progress (
  id uuid not null primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users on delete cascade,
  playlist_id uuid not null references public.playlists on delete cascade,
  last_played_video_id uuid not null references public.videos on delete cascade,
  updated_at timestamp with time zone not null default timezone('utc'::text, now()),
  constraint user_playlist_progress_unique unique (user_id, playlist_id)
);

-- 6. Enable RLS and Apply Policies
alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_videos enable row level security;
alter table public.user_playlist_progress enable row level security;

-- Profiles Policy
create policy "Users can manage own profile" on public.profiles 
for all using (auth.uid() = id);

-- Videos Policy
create policy "Users can manage own videos" on public.videos 
for all using (auth.uid() = user_id);

-- Playlists Policy
create policy "Users can manage own playlists" on public.playlists 
for all using (auth.uid() = user_id);

-- Playlist Videos (Linking Table) Policy
-- A user can manage playlist_videos if they own the playlist
create policy "Users can manage videos in their own playlists" on public.playlist_videos
for all
using (
  exists (
    select 1 from public.playlists 
    where id = playlist_id and user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.playlists 
    where id = playlist_id and user_id = auth.uid()
  )
);

-- User Playlist Progress Policy
create policy "Users can manage own playlist progress" on public.user_playlist_progress 
for all using (auth.uid() = user_id);
