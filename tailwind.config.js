import defaultColors from 'tailwindcss/colors';

// Theme-aware colors: each shade reads an "R G B" CSS variable defined in
// src/index.css (:root = light values, .dark = dark values). Opacity modifiers
// such as bg-ui-900/40 keep working through <alpha-value>.
const themed = (name, shades) =>
    Object.fromEntries(shades.map((s) => [s, `rgb(var(--c-${name}-${s}) / <alpha-value>)`]));

const NEUTRAL_SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const TINT_SHADES = [50, 100, 200];

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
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
                navy: {
                    DEFAULT: '#0c0d10',
                    card: '#161821',
                    surface: '#1c1e2a',
                    elevated: '#22253a',
                },
                brand: {
                    ...themed('brand', [50, 100, 200, 300]),
                    400: '#fb923c',
                    500: '#f97316',
                    600: '#ea580c',
                    700: '#c2410c',
                },
                slate: themed('slate', NEUTRAL_SHADES),
                ui: themed('ui', NEUTRAL_SHADES),
                // Soft status tints (bg-red-50, border-blue-200, ...) adapt to dark mode
                red: { ...defaultColors.red, ...themed('red', TINT_SHADES) },
                rose: { ...defaultColors.rose, ...themed('rose', TINT_SHADES) },
                blue: { ...defaultColors.blue, ...themed('blue', TINT_SHADES) },
                green: { ...defaultColors.green, ...themed('green', TINT_SHADES) },
                emerald: { ...defaultColors.emerald, ...themed('emerald', TINT_SHADES) },
                amber: { ...defaultColors.amber, ...themed('amber', TINT_SHADES) },
            },
            // Only the *surface* meaning of "white" flips in dark mode;
            // text-white / fill-white stay pure white.
            backgroundColor: {
                white: 'rgb(var(--c-surface) / <alpha-value>)',
            },
            borderColor: {
                white: 'rgb(var(--c-surface) / <alpha-value>)',
            },
            boxShadow: {
                'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                'card': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
            },
            borderRadius: {
                '2xl': '16px',
                '3xl': '20px',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
                display: ['Plus Jakarta Sans', 'sans-serif'],
            },
            animation: {
                'float': 'float 6s ease-in-out infinite',
                'float-delayed': 'float 6s ease-in-out 3s infinite',
                'fill-bar': 'fillBar 2s ease-out forwards',
                'pulse-glow': 'pulseGlow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'fade-in-up': 'fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                'shimmer': 'shimmer 2s linear infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-10px)' },
                },
                fillBar: {
                    '0%': { width: '0%' },
                    '100%': { width: '65%' },
                },
                pulseGlow: {
                    '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
                    '50%': { opacity: '0.8', transform: 'scale(1.05)' },
                },
                fadeInUp: {
                    '0%': { opacity: '0', transform: 'translateY(20px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                shimmer: {
                    '0%': { backgroundPosition: '-1000px 0' },
                    '100%': { backgroundPosition: '1000px 0' },
                },
            },
        },
    },
    plugins: [],
}
