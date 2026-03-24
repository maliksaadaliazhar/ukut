-- 1. Friend Requests Table
create table public.friend_requests (
  id uuid not null primary key default uuid_generate_v4(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('pending', 'accepted', 'rejected')) default 'pending',
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  constraint friend_requests_no_self check (sender_id != receiver_id),
  constraint friend_requests_unique unique (sender_id, receiver_id)
);

-- 2. Friends Table
create table public.friends (
  id uuid not null primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  constraint friends_no_self check (user_id != friend_id),
  constraint friends_unique unique (user_id, friend_id)
);

-- 3. Modify existing tables
alter table public.videos 
add column if not exists shared_by uuid references public.profiles(id) on delete set null,
add column if not exists is_shared boolean default false;

alter table public.playlists 
add column if not exists shared_by uuid references public.profiles(id) on delete set null,
add column if not exists is_shared boolean default false;

-- 4. Enable RLS
alter table public.friend_requests enable row level security;
alter table public.friends enable row level security;

-- 5. Friend Requests Policies
create policy "Users can read own requests" on public.friend_requests
for select using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users can send requests" on public.friend_requests
for insert with check (auth.uid() = sender_id);

create policy "Users can update received requests" on public.friend_requests
for update using (auth.uid() = receiver_id);

create policy "Users can delete own requests" on public.friend_requests
for delete using (auth.uid() = sender_id or auth.uid() = receiver_id);

-- 6. Friends Policies
create policy "Users can view own friendships" on public.friends
for select using (auth.uid() = user_id or auth.uid() = friend_id);

create policy "Users can insert own friendships" on public.friends
for insert with check (
  auth.uid() = user_id 
  or 
  (
    auth.uid() = friend_id 
    and exists (
      select 1 from public.friend_requests 
      where sender_id = user_id 
      and receiver_id = friend_id 
      and status = 'accepted'
    )
  )
);

create policy "Users can delete mutual friendships" on public.friends
for delete using (auth.uid() = user_id or auth.uid() = friend_id);

-- 7. Sharing Bypass RLS Policies
create policy "Users can insert shared videos" on public.videos
for insert with check (
  is_shared = true and 
  shared_by = auth.uid() and 
  exists (
    select 1 from public.friends 
    where user_id = auth.uid() and friend_id = videos.user_id
  ) and
  exists (
    select 1 from public.friends 
    where user_id = videos.user_id and friend_id = auth.uid()
  )
);

create policy "Users can insert shared playlists" on public.playlists
for insert with check (
  is_shared = true and 
  shared_by = auth.uid() and 
  exists (
    select 1 from public.friends 
    where user_id = auth.uid() and friend_id = playlists.user_id
  ) and
  exists (
    select 1 from public.friends 
    where user_id = playlists.user_id and friend_id = auth.uid()
  )
);

-- Note: We only bypass RLS for insertion of the shared playlist's videos
create policy "Users can insert shared playlist videos" on public.playlist_videos
for insert with check (
  exists (
    select 1 from public.playlists p 
    where p.id = playlist_id and p.shared_by = auth.uid() and p.is_shared = true
  )
);

-- 8. Profile Search Fix (Allow SELECT on profiles for finding friends)
create policy "Profiles are viewable by everyone" on public.profiles
for select using (true);
