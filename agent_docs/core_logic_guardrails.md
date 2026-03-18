# Core Logic Guardrails

## Progress Tracking Logic
***DO NOT MODIFY*** the React Player / React YouTube state management tracking `progress_seconds`. This state management, explicitly mapped onto Supabase through intervals and unmount hooks (seen in `Player.jsx` and similar components), forms the core of the app's motivation feature. Periodic database syncing ensures users do not lose their video progress.
