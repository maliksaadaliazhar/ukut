-- 1. Create the playlist_cells Table
CREATE TABLE public.playlist_cells (
    id uuid not null primary key default uuid_generate_v4(),
    playlist_id uuid not null references public.playlists on delete cascade,
    type text not null check (type in ('markdown', 'text')),
    content text,
    position integer not null default 0,
    created_at timestamp with time zone not null default timezone('utc'::text, now()),
    -- Added a safety limit to prevent gigantic db blobs
    constraint max_content_length check (char_length(content) <= 30000)
);

-- 2. Enable Row Level Security
ALTER TABLE public.playlist_cells ENABLE ROW LEVEL SECURITY;

-- 3. Policy: Allow users to manage cells in their own playlists
CREATE POLICY "Users can manage cells in their own playlists" ON public.playlist_cells
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.playlists 
    WHERE id = playlist_id AND user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.playlists 
    WHERE id = playlist_id AND user_id = auth.uid()
  )
);

-- 4. Policy: Allow users to insert/edit cells in shared playlists
CREATE POLICY "Users can manage shared playlist cells" ON public.playlist_cells
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.playlists p 
    WHERE p.id = playlist_id AND p.shared_by = auth.uid() AND p.is_shared = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.playlists p 
    WHERE p.id = playlist_id AND p.shared_by = auth.uid() AND p.is_shared = true
  )
);
