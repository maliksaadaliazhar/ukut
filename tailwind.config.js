/** @type {import('tailwindcss').Config} */
export default {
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
            },
            borderRadius: {
                '2xl': '16px',
                '3xl': '20px',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
