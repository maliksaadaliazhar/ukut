# UKut Project Map

## WHAT
UKut is a student-focused, distraction-free YouTube client built with React 19.x, Vite, and React Router DOM. It heavily utilizes React Player and React YouTube for robust embedded playback functionality. The backend and database are powered entirely by Supabase. Playlists support mixed content (videos + Markdown/Text reading cells) for a Coursera/Colab-like learning experience.

## WHY
The primary purpose is to provide a modern, high-performance, and visually appealing learning environment for students. Features include distraction-free viewing, progress tracking for motivation, group creation, collaborative playlist sharing, personal notes, video bookmarks, and structured reading material cells within playlists.

## HOW
- **Commands**: 
  - Install dependencies: `npm install`
  - Run dev server: `cmd.exe /c npm run dev`
  - Build: `npm run build`
- **Architecture**: Modular pattern adhering to `src/components`, `src/pages`, `src/context`, and `src/lib`.
- **Environment Variables**: Managed securely through `import.meta.env` for Supabase connectivity.
- **Agent Constraints**: NEVER open the browser yourself. Always rely on the user to test the application locally.

## Key Dependencies
- `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex` — Markdown & KaTeX rendering for playlist reading cells.
- `@dnd-kit/core`, `@dnd-kit/sortable` — Drag-and-drop reordering for playlist items (videos + cells).
- `react-player`, `react-youtube` — Embedded video playback.
- `@supabase/supabase-js` — Backend connectivity.
- `lucide-react` — Icon library.
- `react-hot-toast` — Notification toasts.

## Important Context (Progressive Disclosure)
Before working on specific parts of the codebase, please read the relevant documentation:
- `agent_docs/ui_design_guidelines.md`: Essential reading before creating or modifying UI components. Details our premium dark theme and glassmorphism tokens.
- `agent_docs/database_rules.md`: Essential reading before modifying database queries or schema. Details Row-Level Security (RLS) and data privacy rules.
- `agent_docs/core_logic_guardrails.md`: Essential reading before modifying the video player or progress tracking logic (`Player.jsx`).

## Agent Behavior Rules
- NEVER rename existing database columns
- NEVER delete existing columns
- NEVER make new columns required
- ALWAYS create migrations instead of modifying tables directly
- ALWAYS read relevant agent_docs before coding
- DO NOT refactor unrelated files
- DO NOT introduce new state management unless necessary
- DO NOT break the mixed-content playlist ordering (videos + cells share a unified `position` index)
- ASK for clarification if schema is unclear
