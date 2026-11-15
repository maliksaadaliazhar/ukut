-- ==============================================================================
-- UKut Study Groups Video & Playlist Sharing RLS Fix (study_groups_sharing_fix.sql)
-- ==============================================================================
-- Run this script in the Supabase SQL Editor to allow study group members
-- to view and share videos and playlists with each other.
-- ==============================================================================

-- 1. Allow authenticated group members to view videos shared to their study groups
DROP POLICY IF EXISTS "Group members can view shared group videos" ON public.videos;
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

-- 2. Allow group members to insert personal copies for fellow study group members
DROP POLICY IF EXISTS "Users can insert shared videos for group members" ON public.videos;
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

-- 3. Allow authenticated group members to view playlists shared to their study groups
DROP POLICY IF EXISTS "Group members can view shared group playlists" ON public.playlists;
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

-- 4. Allow group members to insert personal copies of playlists for fellow group members
DROP POLICY IF EXISTS "Users can insert shared playlists for group members" ON public.playlists;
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

-- 5. Allow authenticated group members to view playlist videos of shared group playlists
DROP POLICY IF EXISTS "Group members can view shared group playlist videos" ON public.playlist_videos;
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
