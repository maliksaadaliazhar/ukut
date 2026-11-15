-- Database Structure for UKut Application

-- 0. Setup Extensions
create extension if not exists "uuid-ossp";

-- 1. Profiles Table
create table public.profiles (
  id uuid not null primary key references auth.users on delete cascade,
  username text unique,
  first_name text,
  last_name text,
  avatar_url text,
  total_watch_seconds integer not null default 0,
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
  shared_by uuid references public.profiles(id) on delete set null,
  is_shared boolean default false,
  notes text,
  bookmarks jsonb default '[]'::jsonb,
  updated_at timestamp with time zone not null default timezone('utc'::text, now()),
  created_at timestamp with time zone not null default timezone('utc'::text, now())
);

-- Trigger: auto-update updated_at on every row update
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create trigger videos_updated_at
  before update on public.videos
  for each row execute procedure public.handle_updated_at();

-- 3. Playlists Table
create table public.playlists (
  id uuid not null primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users,
  title text not null,
  description text,
  is_public boolean default false,
  shared_by uuid references public.profiles(id) on delete set null,
  is_shared boolean default false,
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

-- 6. Friend Requests Table
create table public.friend_requests (
  id uuid not null primary key default uuid_generate_v4(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('pending', 'accepted', 'rejected')) default 'pending',
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  constraint friend_requests_no_self check (sender_id != receiver_id),
  constraint friend_requests_unique unique (sender_id, receiver_id)
);

-- 7. Friends Table
create table public.friends (
  id uuid not null primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  constraint friends_no_self check (user_id != friend_id),
  constraint friends_unique unique (user_id, friend_id)
);

-- 8. Enable RLS and Apply Policies
alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_videos enable row level security;
alter table public.user_playlist_progress enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friends enable row level security;
alter table public.activity_logs enable row level security;

-- Profiles Policy
create policy "Users can manage own profile" on public.profiles 
for all using (auth.uid() = id);

create policy "Profiles are viewable by everyone" on public.profiles
for select using (true);

-- Videos Policy
create policy "Users can manage own videos" on public.videos 
for all using (auth.uid() = user_id);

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

CREATE POLICY "Users can view shared and activity videos" 
ON public.videos FOR SELECT 
TO authenticated 
USING (
    auth.uid() = user_id OR
    (shared_by = auth.uid() AND is_shared = true) OR
    EXISTS (
        SELECT 1 FROM public.activity_feed af
        WHERE af.video_id = videos.id 
        AND (af.receiver_id = auth.uid() OR af.sender_id = auth.uid())
    ) OR
    EXISTS (
        SELECT 1 FROM public.study_group_videos sgv
        JOIN public.study_group_members sgm ON sgm.group_id = sgv.group_id
        WHERE sgv.video_id = videos.id AND sgm.user_id = auth.uid()
    )
);

-- Playlists Policy
create policy "Users can manage own playlists" on public.playlists 
for all using (auth.uid() = user_id);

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

CREATE POLICY "Users can view shared and activity playlists" 
ON public.playlists FOR SELECT 
TO authenticated 
USING (
    auth.uid() = user_id OR
    (shared_by = auth.uid() AND is_shared = true) OR
    EXISTS (
        SELECT 1 FROM public.activity_feed af
        WHERE af.playlist_id = playlists.id 
        AND (af.receiver_id = auth.uid() OR af.sender_id = auth.uid())
    ) OR
    EXISTS (
        SELECT 1 FROM public.study_group_playlists sgp
        JOIN public.study_group_members sgm ON sgm.group_id = sgp.group_id
        WHERE sgp.playlist_id = playlists.id AND sgm.user_id = auth.uid()
    )
);

-- Playlist Videos (Linking Table) Policy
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

create policy "Users can insert shared playlist videos" on public.playlist_videos
for insert with check (
  exists (
    select 1 from public.playlists p 
    where p.id = playlist_id and p.shared_by = auth.uid() and p.is_shared = true
  )
);

-- User Playlist Progress Policy
create policy "Users can manage own playlist progress" on public.user_playlist_progress 
for all using (auth.uid() = user_id);

-- Friend Requests Policies
create policy "Users can read own requests" on public.friend_requests
for select using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users can send requests" on public.friend_requests
for insert with check (auth.uid() = sender_id);

create policy "Users can update received requests" on public.friend_requests
for update using (auth.uid() = receiver_id);

create policy "Users can delete own requests" on public.friend_requests
for delete using (auth.uid() = sender_id or auth.uid() = receiver_id);

-- Friends Policies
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

-- 9. Storage Bucket Restrictions for Avatars
insert into storage.buckets (id, name, public) 
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Avatar images are publicly accessible" 
on storage.objects for select 
using ( bucket_id = 'avatars' );

create policy "Anyone can upload an avatar" 
on storage.objects for insert 
with check ( bucket_id = 'avatars' and owner = auth.uid() );

create policy "Users can update their own avatar" 
on storage.objects for update 
using ( bucket_id = 'avatars' and owner = auth.uid() );

create policy "Users can delete their own avatar" 
on storage.objects for delete 
using ( bucket_id = 'avatars' and owner = auth.uid() );

-- 10. Playlist Cells Table (Reading Material / Mixed Content)
create table public.playlist_cells (
    id uuid not null primary key default uuid_generate_v4(),
    playlist_id uuid not null references public.playlists on delete cascade,
    type text not null check (type in ('markdown', 'text')),
    content text,
    position integer not null default 0,
    created_at timestamp with time zone not null default timezone('utc'::text, now()),
    constraint max_content_length check (char_length(content) <= 30000)
);

alter table public.playlist_cells enable row level security;

create policy "Users can manage cells in their own playlists" on public.playlist_cells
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

create policy "Users can manage shared playlist cells" on public.playlist_cells
for all
using (
  exists (
    select 1 from public.playlists p 
    where p.id = playlist_id and p.shared_by = auth.uid() and p.is_shared = true
  )
)
with check (
  exists (
    select 1 from public.playlists p 
    where p.id = playlist_id and p.shared_by = auth.uid() and p.is_shared = true
  )
);

-- 11. Activity Logs Table
create table public.activity_logs (
  id          uuid not null primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users on delete cascade,
  video_id    uuid references public.videos on delete set null,
  playlist_id uuid references public.playlists on delete set null,
  seconds_watched integer not null default 0,
  session_date date not null default (current_date at time zone 'utc'),
  logged_at   timestamp with time zone not null default timezone('utc'::text, now())
);

create index activity_logs_user_date_idx
  on public.activity_logs (user_id, session_date desc);

create policy "Users can manage own activity logs" on public.activity_logs
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 12. RPC Functions
create or replace function public.increment_watch_seconds(
  p_user_id uuid,
  p_delta   integer
)
returns void
language sql
security definer
as $$
  update public.profiles
  set total_watch_seconds = total_watch_seconds + p_delta
  where id = p_user_id;
$$;

-- Create activity_feed table to track content shared between friends
CREATE TABLE IF NOT EXISTS public.activity_feed (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- If null, it's a broadcast to all friends
    entity_type TEXT NOT NULL CHECK (entity_type IN ('video', 'playlist')),
    video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE,
    playlist_id UUID REFERENCES public.playlists(id) ON DELETE CASCADE,
    message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    
    -- Ensure that at least one of video_id or playlist_id is provided based on entity_type
    CONSTRAINT activity_feed_entity_check CHECK (
        (entity_type = 'video' AND video_id IS NOT NULL AND playlist_id IS NULL) OR
        (entity_type = 'playlist' AND playlist_id IS NOT NULL AND video_id IS NULL)
    )
);

-- Set up Row Level Security (RLS)
ALTER TABLE public.activity_feed ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view activities where they are the sender OR receiver OR it's a broadcast from a friend
CREATE POLICY "Users can view relevant activities"
ON public.activity_feed
FOR SELECT
USING (
    auth.uid() = sender_id 
    OR auth.uid() = receiver_id
    OR (
        receiver_id IS NULL AND 
        auth.uid() IN (
            -- Check if current user is a friend of the sender
            SELECT friend_id FROM public.friends WHERE user_id = activity_feed.sender_id
            UNION
            SELECT user_id FROM public.friends WHERE friend_id = activity_feed.sender_id
        )
    )
);

-- Policy: Users can insert their own activities
CREATE POLICY "Users can insert their own activities"
ON public.activity_feed
FOR INSERT
WITH CHECK (auth.uid() = sender_id);

-- Policy: Users can delete their own activities
CREATE POLICY "Users can delete their own activities"
ON public.activity_feed
FOR DELETE
USING (auth.uid() = sender_id);


-- 13. Study Groups, Memberships, and Shared Playlists
-- ==============================================================================

-- Study Groups Table
CREATE TABLE IF NOT EXISTS public.study_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    invite_code TEXT UNIQUE DEFAULT substring(md5(random()::text) from 1 for 8) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Study Group Members Table
CREATE TABLE IF NOT EXISTS public.study_group_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'member')) DEFAULT 'member',
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT study_group_members_unique UNIQUE (group_id, user_id)
);

-- Study Group Playlists Table (Shared Syllabi in groups)
CREATE TABLE IF NOT EXISTS public.study_group_playlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
    playlist_id UUID REFERENCES public.playlists(id) ON DELETE CASCADE NOT NULL,
    shared_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT study_group_playlists_unique UNIQUE (group_id, playlist_id)
);

-- Enable RLS
ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_group_playlists ENABLE ROW LEVEL SECURITY;

-- Study Groups Policies
CREATE POLICY "study_groups_select" ON public.study_groups 
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create study groups" ON public.study_groups 
FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group admins can update their group" ON public.study_groups 
FOR UPDATE USING (
    auth.uid() = created_by OR
    EXISTS (
        SELECT 1 FROM public.study_group_members 
        WHERE study_group_members.group_id = study_groups.id 
        AND study_group_members.user_id = auth.uid() 
        AND study_group_members.role = 'admin'
    )
);

CREATE POLICY "Group creators can delete group" ON public.study_groups 
FOR DELETE USING (auth.uid() = created_by);

-- Study Group Members Policies
CREATE POLICY "study_group_members_select" ON public.study_group_members 
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can join groups" ON public.study_group_members 
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Members can leave or admins can remove" ON public.study_group_members 
FOR DELETE USING (
    auth.uid() = user_id OR
    EXISTS (
        SELECT 1 FROM public.study_groups 
        WHERE study_groups.id = study_group_members.group_id 
        AND study_groups.created_by = auth.uid()
    )
);

-- Study Group Playlists Policies
CREATE POLICY "study_group_playlists_select" ON public.study_group_playlists 
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Group members can share playlists" ON public.study_group_playlists 
FOR INSERT TO authenticated
WITH CHECK (
    auth.uid() = shared_by AND
    EXISTS (
        SELECT 1 FROM public.study_group_members 
        WHERE study_group_members.group_id = study_group_playlists.group_id 
        AND study_group_members.user_id = auth.uid()
    )
);

CREATE POLICY "study_group_playlists_delete" ON public.study_group_playlists 
FOR DELETE TO authenticated
USING (
    auth.uid() = shared_by OR
    EXISTS (
        SELECT 1 FROM public.study_groups 
        WHERE study_groups.id = study_group_playlists.group_id 
        AND study_groups.created_by = auth.uid()
    )
);


-- Study Group Videos Table (Shared videos in groups)
CREATE TABLE IF NOT EXISTS public.study_group_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
    video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
    shared_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT study_group_videos_unique UNIQUE (group_id, video_id)
);

ALTER TABLE public.study_group_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "study_group_videos_select" ON public.study_group_videos 
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Group members can share videos" ON public.study_group_videos 
FOR INSERT TO authenticated
WITH CHECK (
    auth.uid() = shared_by AND
    EXISTS (
        SELECT 1 FROM public.study_group_members 
        WHERE study_group_members.group_id = study_group_videos.group_id 
        AND study_group_members.user_id = auth.uid()
    )
);

CREATE POLICY "study_group_videos_delete" ON public.study_group_videos 
FOR DELETE TO authenticated
USING (
    auth.uid() = shared_by OR
    EXISTS (
        SELECT 1 FROM public.study_groups 
        WHERE study_groups.id = study_group_videos.group_id 
        AND study_groups.created_by = auth.uid()
    )
);

-- Policies for group members to view and share videos & playlists across groups
CREATE POLICY "Group members can view shared group videos" 
ON public.videos FOR SELECT 
TO authenticated 
USING (
    auth.uid() = user_id OR
    (shared_by = auth.uid() AND is_shared = true) OR
    EXISTS (
        SELECT 1 FROM public.study_group_videos sgv
        JOIN public.study_group_members sgm ON sgm.group_id = sgv.group_id
        WHERE sgv.video_id = videos.id AND sgm.user_id = auth.uid()
    )
);

CREATE POLICY "Users can insert shared videos for group members" 
ON public.videos FOR INSERT 
TO authenticated 
WITH CHECK (
    is_shared = true AND
    shared_by = auth.uid() AND
    EXISTS (
        SELECT 1 FROM public.study_group_members m1
        JOIN public.study_group_members m2 ON m1.group_id = m2.group_id
        WHERE m1.user_id = auth.uid() AND m2.user_id = videos.user_id
    )
);

CREATE POLICY "Group members can view shared group playlists" 
ON public.playlists FOR SELECT 
TO authenticated 
USING (
    auth.uid() = user_id OR
    (shared_by = auth.uid() AND is_shared = true) OR
    EXISTS (
        SELECT 1 FROM public.study_group_playlists sgp
        JOIN public.study_group_members sgm ON sgm.group_id = sgp.group_id
        WHERE sgp.playlist_id = playlists.id AND sgm.user_id = auth.uid()
    )
);

CREATE POLICY "Users can insert shared playlists for group members" 
ON public.playlists FOR INSERT 
TO authenticated 
WITH CHECK (
    is_shared = true AND
    shared_by = auth.uid() AND
    EXISTS (
        SELECT 1 FROM public.study_group_members m1
        JOIN public.study_group_members m2 ON m1.group_id = m2.group_id
        WHERE m1.user_id = auth.uid() AND m2.user_id = playlists.user_id
    )
);

CREATE POLICY "Group members can view shared group playlist videos" 
ON public.playlist_videos FOR SELECT 
TO authenticated 
USING (
    EXISTS (
        SELECT 1 FROM public.playlists p
        WHERE p.id = playlist_videos.playlist_id AND (
            p.user_id = auth.uid() OR
            (p.shared_by = auth.uid() AND p.is_shared = true) OR
            EXISTS (
                SELECT 1 FROM public.study_group_playlists sgp
                JOIN public.study_group_members sgm ON sgm.group_id = sgp.group_id
                WHERE sgp.playlist_id = p.id AND sgm.user_id = auth.uid()
            )
        )
    )
);


-- 14. Chat Messages Table (Direct and Group Text Messages)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- NULL when sent to a group
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE,  -- NULL when sent to a direct friend
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT chat_target_check CHECK (
        (receiver_id IS NOT NULL AND group_id IS NULL) OR
        (group_id IS NOT NULL AND receiver_id IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS chat_messages_friend_idx 
ON public.chat_messages (sender_id, receiver_id, created_at);

CREATE INDEX IF NOT EXISTS chat_messages_group_idx 
ON public.chat_messages (group_id, created_at);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "chat_messages_select" 
ON public.chat_messages FOR SELECT 
TO authenticated 
USING (
    auth.uid() = sender_id OR
    auth.uid() = receiver_id OR
    (
        group_id IS NOT NULL AND
        EXISTS (
            SELECT 1 FROM public.study_group_members 
            WHERE study_group_members.group_id = chat_messages.group_id 
            AND study_group_members.user_id = auth.uid()
        )
    )
);

CREATE POLICY "chat_messages_insert" 
ON public.chat_messages FOR INSERT 
TO authenticated 
WITH CHECK (
    auth.uid() = sender_id AND (
        (receiver_id IS NOT NULL) OR
        (group_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.study_group_members 
            WHERE study_group_members.group_id = chat_messages.group_id 
            AND study_group_members.user_id = auth.uid()
        ))
    )
);

CREATE POLICY "chat_messages_delete" 
ON public.chat_messages FOR DELETE 
TO authenticated 
USING (auth.uid() = sender_id);

-- Enable Realtime publication for chat_messages
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

