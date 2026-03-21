# Database Rules & Schema (agent_docs/database_rules.md)

## Schema Overview
See `database.sql` for the full, complete setup script of the database tables:
- `profiles`
- `videos`
- `playlists`
- `playlist_videos`
- `user_playlist_progress`

## Row-Level Security (RLS)
***CRITICAL***: Supabase Row-Level Security policies MUST remain fully intact. These policies are foundational for ensuring student data privacy, thereby guaranteeing that users can safely interact within groups and playlists without unauthorized exposure.
Always consult `database.sql` for the correct implementation of these RLS policies when dealing with database migrations.
- `public.playlist_videos` inherently trusts the user_id map from the related `public.playlists` table.

## Data Integrity
Video records (`progress_seconds`, `duration_seconds`, `is_completed`), personal playlists, profile associations, and resume checkpoints in `user_playlist_progress` must be strictly isolated on a per-user/collaborator basis.
