# UKut Project Map

## WHAT
UKut is a student-focused, distraction-free YouTube client built with React 19.x, Vite, and React Router DOM. It heavily utilizes React Player and React YouTube for robust embedded playback functionality. The backend and database are powered entirely by Supabase.

## WHY
The primary purpose is to provide a modern, high-performance, and visually appealing learning environment for students. Features include distraction-free viewing, progress tracking for motivation, group creation, collaborative playlist sharing, personal notes, and video bookmarks.

## HOW
- **Commands**: 
  - Install dependencies: `npm install`
  - Run dev server: `cmd.exe /c npm run dev`
  - Build: `npm run build`
- **Architecture**: Modular pattern adhering to `src/components`, `src/pages`, `src/context`, and `src/lib`.
- **Environment Variables**: Managed securely through `import.meta.env` for Supabase connectivity.
- **Agent Constraints**: NEVER open the browser yourself. Always rely on the user to test the application locally.

## Important Context (Progressive Disclosure)
Before working on specific parts of the codebase, please read the relevant documentation:
- `agent_docs/ui_design_guidelines.md`: Essential reading before creating or modifying UI components. Details our premium dark theme and glassmorphism tokens.
- `agent_docs/database_rules.md`: Essential reading before modifying database queries or schema. Details Row-Level Security (RLS) and data privacy rules.
- `agent_docs/core_logic_guardrails.md`: Essential reading before modifying the video player or progress tracking logic (`Player.jsx`).
