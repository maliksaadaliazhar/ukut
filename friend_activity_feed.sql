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
