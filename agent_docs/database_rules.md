# Database Rules & Schema (agent_docs/database_rules.md)

## Schema Overview
See `database.sql` for the full, complete setup script of the database tables:
- `profiles`
- `videos`
- `playlists`
- `playlist_videos`
- `playlist_cells` — Reading material cells (Markdown/Text) embedded within playlists
- `user_playlist_progress`
- `friend_requests`
- `friends`
- `storage.buckets` (`avatars`)
- `storage.objects`

## Row-Level Security (RLS)
***CRITICAL***: Supabase Row-Level Security policies MUST remain fully intact. These policies are foundational for ensuring student data privacy, thereby guaranteeing that users can safely interact within groups and playlists without unauthorized exposure.

### Content Sharing RLS Bypasses
To securely bypass default restrictions solely for the "content sharing" feature, specific `insert` policies have been added for `videos`, `playlists`, and `playlist_videos`.
These policies allow a user to insert data into *another user's account* ONLY IF:
1. They assert the payload is marked `is_shared = true`.
2. They identify themselves accurately (`shared_by = auth.uid()`).
3. An explicit database lookup verifies they are established mutual friends inside the `friends` table.
Do not modify these bypasses lightly as they gatekeep anti-spam protections.

### Mutual Constraints
The mutual friendship insertion within `friends` allows bidirectional insertions `A -> B` and `B -> A` if the executing client can prove a pending `friend_requests` relationship has been simultaneously marked as `accepted`.

### Regular Policies
Always consult `database.sql` for the correct implementation of these RLS policies when dealing with database migrations.
- `public.playlist_videos` inherently trusts the user_id map from the related `public.playlists` table.
- `public.playlist_cells` follows the same RLS pattern as `playlist_videos` — access is granted based on ownership of the parent playlist or shared access.
- `storage.objects` explicitly restricts the `avatars` bucket to allow authenticated users to only insert/update/delete their own avatar files via `owner = auth.uid()`.

## Mixed Content Ordering
Playlists use a unified `position` integer to interleave videos (`playlist_videos`) and reading cells (`playlist_cells`). Both tables share the same position index space for a single playlist.
- When reordering, both tables must be updated simultaneously.
- When inserting a new item, all subsequent positions must be recalculated.
- Content limit: `playlist_cells.content` is capped at 30,000 characters via a database `CHECK` constraint.

## Data Integrity
Video records (`progress_seconds`, `duration_seconds`, `is_completed`), personal playlists, profile associations, and resume checkpoints in `user_playlist_progress` must be strictly isolated on a per-user/collaborator basis.
