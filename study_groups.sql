-- ==============================================================================
-- UKut Study Groups Schema Migration (study_groups.sql)
-- ==============================================================================
-- Run this script in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query).
-- It creates the tables and RLS policies for Study Groups, Memberships, and Shared Playlists.
-- ==============================================================================

-- 1. Create study_groups Table
CREATE TABLE IF NOT EXISTS public.study_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    invite_code TEXT UNIQUE DEFAULT substring(md5(random()::text) from 1 for 8) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create study_group_members Table
CREATE TABLE IF NOT EXISTS public.study_group_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'member')) DEFAULT 'member',
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT study_group_members_unique UNIQUE (group_id, user_id)
);

-- 3. Create study_group_playlists Table (Shared syllabi within groups)
CREATE TABLE IF NOT EXISTS public.study_group_playlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
    playlist_id UUID REFERENCES public.playlists(id) ON DELETE CASCADE NOT NULL,
    shared_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT study_group_playlists_unique UNIQUE (group_id, playlist_id)
);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_group_playlists ENABLE ROW LEVEL SECURITY;

-- 5. Policies for study_groups
-- Authenticated users can view groups (required for invite code lookup & browsing joined groups)
CREATE POLICY "study_groups_select"
ON public.study_groups FOR SELECT
TO authenticated
USING (true);

-- Any authenticated user can create a group
CREATE POLICY "Users can create study groups"
ON public.study_groups FOR INSERT
WITH CHECK (auth.uid() = created_by);

-- Group admins can update group details
CREATE POLICY "Group admins can update their group"
ON public.study_groups FOR UPDATE
USING (
    auth.uid() = created_by OR
    EXISTS (
        SELECT 1 FROM public.study_group_members 
        WHERE study_group_members.group_id = study_groups.id 
        AND study_group_members.user_id = auth.uid() 
        AND study_group_members.role = 'admin'
    )
);

-- Group creator can delete group
CREATE POLICY "Group creators can delete group"
ON public.study_groups FOR DELETE
USING (auth.uid() = created_by);

-- 6. Policies for study_group_members
-- Authenticated users can view group rosters (non-recursive)
CREATE POLICY "study_group_members_select"
ON public.study_group_members FOR SELECT
TO authenticated
USING (true);

-- Users can join a group (insert membership for themselves)
CREATE POLICY "Users can join groups"
ON public.study_group_members FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Members can leave (delete own membership) or group creator can remove members
CREATE POLICY "Members can leave or admins can remove"
ON public.study_group_members FOR DELETE
USING (
    auth.uid() = user_id OR
    EXISTS (
        SELECT 1 FROM public.study_groups 
        WHERE study_groups.id = study_group_members.group_id 
        AND study_groups.created_by = auth.uid()
    )
);

-- 7. Policies for study_group_playlists
-- Authenticated users can view shared playlists
CREATE POLICY "study_group_playlists_select"
ON public.study_group_playlists FOR SELECT
TO authenticated
USING (true);

-- Group members can share playlists to the group
CREATE POLICY "Group members can share playlists"
ON public.study_group_playlists FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = shared_by AND
    EXISTS (
        SELECT 1 FROM public.study_group_members 
        WHERE study_group_members.group_id = study_group_playlists.group_id 
        AND study_group_members.user_id = auth.uid()
    )
);

-- Sharer or group creator can delete shared playlist from group
CREATE POLICY "study_group_playlists_delete"
ON public.study_group_playlists FOR DELETE
TO authenticated
USING (
    auth.uid() = shared_by OR
    EXISTS (
        SELECT 1 FROM public.study_groups 
        WHERE study_groups.id = study_group_playlists.group_id 
        AND study_groups.created_by = auth.uid()
    )
);


-- 8. Create study_group_videos Table (Shared videos within groups)
CREATE TABLE IF NOT EXISTS public.study_group_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
    video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
    shared_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT study_group_videos_unique UNIQUE (group_id, video_id)
);

ALTER TABLE public.study_group_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "study_group_videos_select"
ON public.study_group_videos FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Group members can share videos"
ON public.study_group_videos FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = shared_by AND
    EXISTS (
        SELECT 1 FROM public.study_group_members 
        WHERE study_group_members.group_id = study_group_videos.group_id 
        AND study_group_members.user_id = auth.uid()
    )
);

CREATE POLICY "study_group_videos_delete"
ON public.study_group_videos FOR DELETE
TO authenticated
USING (
    auth.uid() = shared_by OR
    EXISTS (
        SELECT 1 FROM public.study_groups 
        WHERE study_groups.id = study_group_videos.group_id 
        AND study_groups.created_by = auth.uid()
    )
);

-- 9. Sharing Policies on Videos and Playlists for Group Members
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
