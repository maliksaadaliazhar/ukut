# UI Design Guidelines
The application uses a curated Warm Dark Theme with subtle glassmorphism aesthetics, designed to feel premium, modern, and mobile-inspired. The central design system is defined in `src/index.css` and `tailwind.config.js`.

## Core Tokens
- **Color Palette**:
  - Backgrounds: Primary `var(--bg-primary) (#0c0d10)`, Secondary `var(--bg-secondary) (#161821)`, Surface `var(--surface) (#1c1e2a)`.
  - Accents: Primary Accent `var(--accent-primary) (#F4845F)` (Salmon/Coral) and Secondary `var(--accent-secondary) (#E8A87C)`.
  - Status Indicators: Progress bars and completed badges use Green (`#4ADE80`). Ongoing states use Coral (`#F4845F`).
- **Borders & Shadows**: Subtle borders `rgba(255, 255, 255, 0.06)` are used to separate surfaces. Shadows often use a warm glow (e.g., `rgba(244, 132, 95, 0.2)`).
- **Typography**: Strictly uses the `Inter` font family. UI elements like buttons, badges, and tiny labels often use `uppercase tracking-wider` for a clean, modern look.
- **Corner Radii**: Cards use `rounded-2xl`, smaller items like buttons or inputs use `rounded-xl` or `rounded-lg`. Badges are pill-shaped (`rounded-full`).

## Card & Component Interactions
- **Cards**: All video and playlist cards lift as a whole unit on hover (`hover:-translate-y-1 hover:scale-[1.02]`) with an intensified drop shadow. The hover background color transitions subtly to `#a86658`. No internal elements (like the thumbnail alone) should scale independently to avoid disjointed animations.
- **Text**: Titles on cards remain solid white/gray (`#F0F0F0`) on hover. Do not apply accent colors to card titles on hover. 
- **Buttons**: The primary button style features a smooth coral background with a warm glow shadow. Ghost buttons use transparent backgrounds and transition colors smoothly without dominating the visual hierarchy.

## Playlist Reading Cells (Mixed Content)
Playlists support Markdown and Text cells interleaved with videos. The following design rules apply:
- **Cell Container**: Background `#13141a` with a left accent border (`border-l-2 border-[#E8A87C]/20`). Cells have `my-2 rounded-xl` for visual separation from video items.
- **Cell Text Colors**: Body text uses `#c9ccd6` (soft gray, easy on eyes). Headings use `#F0F0F0`. Bold text uses `#F0F0F0`. Links use the primary accent `#F4845F`.
- **Cell Typography**: Line height `1.85` for body text for Colab-like readability. Headings have generous top/bottom margins (e.g., h1: `mt-6 mb-3`, h2: `mt-5 mb-2.5`). Font size `0.94rem` for body content.
- **Content Max Width**: Cell prose content is capped at `max-w-4xl` (896px) to prevent text from stretching too wide on large screens.
- **Inline Code**: Uses `bg-[rgba(255,255,255,0.06)]` with accent-colored text `#E8A87C`.
- **Code Blocks**: Background `#0c0d10` with subtle borders, `font-mono text-sm`.
- **Editor**: Textarea background `#161821`, `font-mono text-sm leading-[1.8]`. Save/Cancel toolbar always visible during editing. Ctrl+S shortcut for saving.

## Batch Selection UI
- **BatchToolbar**: A fixed-bottom floating glassmorphism toolbar that appears when items are selected. Uses `backdrop-blur-xl` and warm dark backgrounds.
- **Selection Checkboxes**: Overlay on card thumbnails with accent border when selected.

## Styling Consistency
New UI additions MUST adhere to these design tokens. Avoid generic tailwind colors (no generic reds, blues). Stick to the established color scheme, smooth transitions (`duration-200 ease-out`), and micro-interactive hover states. Use Flexbox or CSS Grid exclusively to ensure the layout remains responsive across mobile and desktop.
