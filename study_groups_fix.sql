-- ==============================================================================
-- UKut Study Groups RLS Fix (study_groups_fix.sql)
-- ==============================================================================
-- Run this in Supabase SQL Editor to resolve the infinite recursion in RLS policies.
-- ==============================================================================

-- 1. Drop the recursive policies
DROP POLICY IF EXISTS "Members can view roster of their groups" ON public.study_group_members;
DROP POLICY IF EXISTS "Users can view groups they belong to" ON public.study_groups;
DROP POLICY IF EXISTS "Group members can view group playlists" ON public.study_group_playlists;
DROP POLICY IF EXISTS "Group members can share playlists" ON public.study_group_playlists;
DROP POLICY IF EXISTS "study_groups_select" ON public.study_groups;
DROP POLICY IF EXISTS "study_group_members_select" ON public.study_group_members;
DROP POLICY IF EXISTS "study_group_playlists_select" ON public.study_group_playlists;
DROP POLICY IF EXISTS "study_group_playlists_delete" ON public.study_group_playlists;

-- 2. Allow authenticated users to view groups (required for invite code lookup & joining)
CREATE POLICY "study_groups_select" 
ON public.study_groups 
FOR SELECT 
TO authenticated 
USING (true);

-- 3. Allow authenticated users to view group members (avoids recursive self-lookup)
CREATE POLICY "study_group_members_select" 
ON public.study_group_members 
FOR SELECT 
TO authenticated 
USING (true);

-- 4. Allow authenticated users to view shared playlists
CREATE POLICY "study_group_playlists_select" 
ON public.study_group_playlists 
FOR SELECT 
TO authenticated 
USING (true);

-- 5. Allow group members to share playlists into the group
CREATE POLICY "Group members can share playlists"
ON public.study_group_playlists 
FOR INSERT 
TO authenticated
WITH CHECK (
    auth.uid() = shared_by AND EXISTS (
        SELECT 1 FROM public.study_group_members 
        WHERE study_group_members.group_id = study_group_playlists.group_id 
        AND study_group_members.user_id = auth.uid()
    )
);

-- 6. Allow playlist sharer or group creator to remove a shared playlist
CREATE POLICY "study_group_playlists_delete"
ON public.study_group_playlists
FOR DELETE
TO authenticated
USING (
    auth.uid() = shared_by OR
    EXISTS (
        SELECT 1 FROM public.study_groups 
        WHERE study_groups.id = study_group_playlists.group_id 
        AND study_groups.created_by = auth.uid()
    )
);
