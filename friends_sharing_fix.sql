-- ==============================================================================
-- UKut Friends & Groups Video Sharing RLS Fix (friends_sharing_fix.sql)
-- ==============================================================================
-- Run this script in the Supabase SQL Editor so shared videos and playlists
-- appear with full thumbnails and details in Friends Chat and Study Groups.
-- ==============================================================================

-- 1. Video SELECT Policy: Allow viewing personal videos, shared activity feed videos, and group videos
DROP POLICY IF EXISTS "Users can view shared and activity videos" ON public.videos;
DROP POLICY IF EXISTS "Group members can view shared group videos" ON public.videos;
DROP POLICY IF EXISTS "Sharers can view shared videos" ON public.videos;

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

-- 2. Playlists SELECT Policy: Allow viewing personal playlists, shared activity feed playlists, and group playlists
DROP POLICY IF EXISTS "Users can view shared and activity playlists" ON public.playlists;
DROP POLICY IF EXISTS "Group members can view shared group playlists" ON public.playlists;
DROP POLICY IF EXISTS "Sharers can view shared playlists" ON public.playlists;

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

-- 3. Playlist Videos SELECT Policy: Allow viewing playlist videos linked to shared playlists
DROP POLICY IF EXISTS "Users can view shared and activity playlist videos" ON public.playlist_videos;
DROP POLICY IF EXISTS "Group members can view shared group playlist videos" ON public.playlist_videos;

CREATE POLICY "Users can view shared and activity playlist videos" 
ON public.playlist_videos FOR SELECT 
TO authenticated 
USING (
    EXISTS (
        SELECT 1 FROM public.playlists p
        WHERE p.id = playlist_videos.playlist_id AND (
            p.user_id = auth.uid() OR
            (p.shared_by = auth.uid() AND p.is_shared = true) OR
            EXISTS (
                SELECT 1 FROM public.activity_feed af
                WHERE af.playlist_id = p.id 
                AND (af.receiver_id = auth.uid() OR af.sender_id = auth.uid())
            ) OR
            EXISTS (
                SELECT 1 FROM public.study_group_playlists sgp
                JOIN public.study_group_members sgm ON sgm.group_id = sgp.group_id
                WHERE sgp.playlist_id = p.id AND sgm.user_id = auth.uid()
            )
        )
    )
);
