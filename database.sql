-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Profiles Table
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  username text unique,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Profiles RLS
alter table public.profiles enable row level security;
create policy "Public profiles are viewable by everyone." on public.profiles for select using (true);
create policy "Users can insert their own profile." on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile." on public.profiles for update using (auth.uid() = id);

-- 2. Videos Table
create table public.videos (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  youtube_id text not null,
  title text not null,
  description text,
  thumbnail_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Videos RLS
alter table public.videos enable row level security;
create policy "Users can view their own videos." on public.videos for select using (auth.uid() = user_id);
create policy "Users can insert their own videos." on public.videos for insert with check (auth.uid() = user_id);
create policy "Users can update their own videos." on public.videos for update using (auth.uid() = user_id);
create policy "Users can delete their own videos." on public.videos for delete using (auth.uid() = user_id);

-- 3. Playlists Table
create table public.playlists (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  description text,
  is_public boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Playlists RLS
alter table public.playlists enable row level security;
create policy "Users can view their own playlists." on public.playlists for select using (auth.uid() = user_id);
create policy "Public playlists are viewable by everyone." on public.playlists for select using (is_public = true);
create policy "Users can insert their own playlists." on public.playlists for insert with check (auth.uid() = user_id);
create policy "Users can update their own playlists." on public.playlists for update using (auth.uid() = user_id);
create policy "Users can delete their own playlists." on public.playlists for delete using (auth.uid() = user_id);

-- 4. Playlist Videos (Many-to-Many)
create table public.playlist_videos (
  playlist_id uuid references public.playlists on delete cascade not null,
  video_id uuid references public.videos on delete cascade not null,
  position integer not null default 0,
  added_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (playlist_id, video_id)
);

-- Playlist Videos RLS
alter table public.playlist_videos enable row level security;
create policy "Users can view playlist videos if they own the playlist or it's public" 
  on public.playlist_videos for select 
  using (
    exists (
      select 1 from public.playlists p 
      where p.id = playlist_videos.playlist_id 
      and (p.user_id = auth.uid() or p.is_public = true)
    )
  );

create policy "Users can insert videos to their own playlists" 
  on public.playlist_videos for insert 
  with check (
    exists (
      select 1 from public.playlists p 
      where p.id = playlist_videos.playlist_id 
      and p.user_id = auth.uid()
    )
  );

create policy "Users can delete videos from their own playlists" 
  on public.playlist_videos for delete 
  using (
    exists (
      select 1 from public.playlists p 
      where p.id = playlist_videos.playlist_id 
      and p.user_id = auth.uid()
    )
  );
