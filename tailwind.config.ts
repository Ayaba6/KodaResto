import type { Config } from 'tailwindcss';

// Palette KodaResto : vert forêt (fraîcheur), rouge piment (appétit), jaune mangue (mise en avant)
const piment = {
  50: '#FDEEEA', 100: '#FAD6CD', 200: '#F4AC9B', 300: '#EC7F66', 400: '#E35A3D',
  500: '#D8432A', 600: '#C2361E', 700: '#9E2B17', 800: '#7A2214', 900: '#561810',
};

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#F2F5F3', 100: '#E2E9E5', 200: '#C6D3CC', 300: '#97AA9F', 400: '#687C71',
          500: '#4C5E54', 600: '#36473E', 700: '#253930', 800: '#173B2D', 900: '#0F2E22', 950: '#08201A',
        },
        piment,
        brand: piment,
        mangue: { 50: '#FFF8E1', 100: '#FFEDB3', 200: '#FFE08A', 300: '#FFD45C', 400: '#FBC02D', 500: '#F5B400', 600: '#D99A00', 700: '#A87700' },
        canvas: '#F6F7F4',
        ok: { 50: '#E7F5EC', 600: '#1E8A4C', 700: '#176E3C' },
        warn: { 50: '#FEF3E7', 600: '#C2620C', 700: '#9A4D0A' },
      },
      fontFamily: {
        sans: ['var(--font-plex)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-plex)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
