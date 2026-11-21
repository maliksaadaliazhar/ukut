/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/popup/**/*.{js,jsx,html}',
  ],
  theme: {
    extend: {
      colors: {
        coral: {
          DEFAULT: '#F4845F',
          hover: '#e6734e',
          soft: 'rgba(244, 132, 95, 0.12)',
          glow: 'rgba(244, 132, 95, 0.25)',
        },
        brand: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        navy: {
          DEFAULT: '#0c0d10',
          card: '#161821',
          surface: '#1c1e2a',
          elevated: '#22253a',
        },
        ui: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
      },
    },
  },
  plugins: [],
};
