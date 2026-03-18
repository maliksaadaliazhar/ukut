# UI Design Guidelines
The application heavily relies on a curated Premium Dark Theme and Glassmorphism aesthetics defined in `src/index.css`.

## Core Tokens
- **Color Palette**:
  - Backgrounds: Primary `var(--bg-primary) (#0f172a)`, Secondary `var(--bg-secondary) (#1e293b)`.
  - Accents: Primary Accent `var(--accent-primary) (#6366f1)` and dynamic `var(--accent-gradient)` (`linear-gradient(135deg, #6366f1 0%, #a855f7 100%)`).
- **Glassmorphism**: Built-in utility classes `.glass-panel` and `.glass-card` handle backdrop filters, opacities, and borders.
- **Typography**: Strictly uses the 'Inter' font family with specific weights (300 to 700). 
- **Buttons**: Core button logic is defined using `.btn`, `.btn-primary` (gradient with shadow), and `.btn-secondary` classes.

## Styling Consistency
New UI additions MUST adhere to `index.css` design tokens. Avoid haphazard generic colors; use the established curated colors, smooth gradient buttons, and micro-interactive hover states.

## Responsive Layout
Reusable flexbox containers (`.container`, `.page-wrapper`) should be respected, ensuring support ranging from mobile up to desktop.
