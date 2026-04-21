# Core Logic Guardrails

## Progress Tracking Logic
***DO NOT MODIFY*** the React Player / React YouTube state management tracking `progress_seconds`, `duration_seconds`, and `is_completed` triggers. This state management, explicitly mapped onto Supabase through intervals and unmount hooks (seen in `Player.jsx` and `VideoPlayer.jsx`), forms the core of the app's motivation feature. Periodic database syncing ensures users do not lose their video progress.

## Mixed Content Playlist Ordering
***DO NOT BREAK*** the unified position index system used for playlists. Videos (`playlist_videos`) and reading cells (`playlist_cells`) share the same `position` integer space within a playlist. 
- `PlaylistView.jsx` fetches both tables, merges them into a single sorted array (`playlistItems`), and uses `@dnd-kit/sortable` for drag-and-drop reordering.
- On drag end, the handler splits updated items back into video updates and cell updates and upserts them to their respective tables simultaneously.
- The `SortablePlaylistItem` component dynamically renders either a video row or a cell (read/edit mode) based on the `item.type` field.
- Cells are identified by having a `type` property (`'markdown'` or `'text'`). Videos do NOT have a `type` property — this distinction is used everywhere to differentiate them (e.g., `item.type ? 'cell' : 'video'`).

## Player Page Independence
The `Player.jsx` page fetches only from `playlist_videos` (not `playlist_cells`) since cells are reading-only content and do not participate in video playback sequences. Do not inject cell logic into the player flow.
