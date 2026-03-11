-- 1. Update Videos Table to match frontend schema
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS url text;
ALTER TABLE public.videos ADD COLUMN IF NOT EXISTS source text;

-- Fill existing rows if any
UPDATE public.videos SET url = 'temp', source = 'direct' WHERE url IS NULL;

-- Set required constraints
ALTER TABLE public.videos ALTER COLUMN url SET NOT NULL;
ALTER TABLE public.videos ALTER COLUMN source SET NOT NULL;

-- Drop old unused columns
ALTER TABLE public.videos DROP COLUMN IF EXISTS youtube_id CASCADE;
ALTER TABLE public.videos DROP COLUMN IF EXISTS description CASCADE;
ALTER TABLE public.videos DROP COLUMN IF EXISTS thumbnail_url CASCADE;

-- 2. Update Playlist Videos Table
-- The frontend expects 'id' as the primary key for simple deletion/rendering
ALTER TABLE public.playlist_videos DROP CONSTRAINT IF EXISTS playlist_videos_pkey CASCADE;
ALTER TABLE public.playlist_videos ADD COLUMN IF NOT EXISTS id uuid DEFAULT uuid_generate_v4() PRIMARY KEY;
ALTER TABLE public.playlist_videos ADD CONSTRAINT playlist_videos_unique_video UNIQUE (playlist_id, video_id);

-- 3. Add UPDATE policy for Playlist Videos
-- This is necessary for updating the 'position' column when drag-and-dropping videos
DROP POLICY IF EXISTS "Users can update videos in their own playlists" ON public.playlist_videos;
CREATE POLICY "Users can update videos in their own playlists" 
  ON public.playlist_videos FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM public.playlists p 
      WHERE p.id = playlist_videos.playlist_id 
      AND p.user_id = auth.uid()
    )
  );
