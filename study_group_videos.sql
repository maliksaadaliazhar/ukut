-- ==============================================================================
-- UKut Study Group Videos Migration (study_group_videos.sql)
-- ==============================================================================
-- Run this script in Supabase SQL Editor to enable sharing standalone videos in Study Groups.
-- ==============================================================================

-- 1. Create study_group_videos Table
CREATE TABLE IF NOT EXISTS public.study_group_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
    video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
    shared_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT study_group_videos_unique UNIQUE (group_id, video_id)
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.study_group_videos ENABLE ROW LEVEL SECURITY;

-- 3. Non-recursive Policies
DROP POLICY IF EXISTS "study_group_videos_select" ON public.study_group_videos;
DROP POLICY IF EXISTS "Group members can share videos" ON public.study_group_videos;
DROP POLICY IF EXISTS "study_group_videos_delete" ON public.study_group_videos;

CREATE POLICY "study_group_videos_select" 
ON public.study_group_videos FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Group members can share videos" 
ON public.study_group_videos FOR INSERT 
TO authenticated
WITH CHECK (
    auth.uid() = shared_by AND EXISTS (
        SELECT 1 FROM public.study_group_members 
        WHERE study_group_members.group_id = study_group_videos.group_id 
        AND study_group_members.user_id = auth.uid()
    )
);

CREATE POLICY "study_group_videos_delete" 
ON public.study_group_videos FOR DELETE 
TO authenticated
USING (
    auth.uid() = shared_by OR EXISTS (
        SELECT 1 FROM public.study_groups 
        WHERE study_groups.id = study_group_videos.group_id 
        AND study_groups.created_by = auth.uid()
    )
);
