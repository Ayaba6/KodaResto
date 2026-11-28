import type { Config } from 'tailwindcss';

const bissap = {
  50: '#FCEEF3', 100: '#F8D5E1', 200: '#F0A9C2', 300: '#E27A9F', 400: '#D45685',
  500: '#C93A6E', 600: '#B4235A', 700: '#941B4A', 800: '#74163B', 900: '#4F0F28',
};

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#F3F5F9', 100: '#E4E8F0', 200: '#C9D0DE', 300: '#9AA6BD', 400: '#6B7A96',
          500: '#4A5875', 600: '#34415C', 700: '#263250', 800: '#1B2642', 900: '#14213D', 950: '#0C1529',
        },
        bissap,
        brand: bissap,
        canvas: '#F5F6F8',
        ok: { 50: '#E8F5EF', 600: '#127A5B', 700: '#0E6049' },
        warn: { 50: '#FDF5E6', 600: '#B7791F', 700: '#8F5E17' },
      },
      fontFamily: {
        sans: ['var(--font-plex)', 'system-ui', 'sans-serif'],
        condensed: ['var(--font-plex-cond)', 'var(--font-plex)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
