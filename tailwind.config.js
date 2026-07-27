/** @type {import('tailwindcss').Config} */

/**
 * Team colours are injected at runtime as `--team-primary` / `--team-secondary`
 * / `--team-accent` (space-separated RGB channels, e.g. `255 46 136`) on the
 * album shell. Exposing them here lets every Tailwind colour utility —
 * including `/50` alpha modifiers — react to the active team.
 */
const channelVar = (name) => `rgb(var(${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        indigo: {
          deep: '#1B0B3B',
        },
        ink: '#0A0A0F',
        cyan: {
          electric: '#00E5FF',
        },
        magenta: '#FF2E88',
        sun: '#FFD200',
        /* ── Poster palette (landing page) ──────────────────────────────
           Sampled from the reference key art: an acid lime field, a deep
           saturated grass green panel on the right, and a brighter leaf
           green for the shard behind the figure. */
        acid: {
          DEFAULT: '#C8F031',
          light: '#D7F84A',
          deep: '#B2E512',
        },
        grass: {
          DEFAULT: '#22C33C',
          light: '#3CDD53',
          dark: '#0E9B2F',
        },
        leaf: '#4BE04F',
        team: {
          primary: channelVar('--team-primary'),
          secondary: channelVar('--team-secondary'),
          accent: channelVar('--team-accent'),
        },
      },
      fontFamily: {
        display: ['Anton', 'Arial Narrow', 'Haettenschweiler', 'Impact', 'sans-serif'],
        /* The wide grotesk used for the landing poster type. Archivo carries a
           width axis, so one family covers both the headline (900 / 118%) and
           the little rail labels (800 / 100%). */
        poster: ['Archivo', 'Archivo Black', 'Helvetica Neue', 'Arial Black', 'sans-serif'],
        ui: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
        pill: '999px',
      },
      letterSpacing: {
        mega: '0.42em',
        rail: '0.28em',
      },
      boxShadow: {
        sticker: '0 2px 4px rgb(0 0 0 / 0.18), 0 12px 28px -8px rgb(0 0 0 / 0.45)',
        'sticker-lift': '0 6px 10px rgb(0 0 0 / 0.2), 0 28px 56px -12px rgb(0 0 0 / 0.6)',
        pill: 'inset 0 0 0 1px rgb(255 255 255 / 0.35)',
      },
      screens: {
        xs: '390px',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-140%) skewX(-18deg)' },
          '100%': { transform: 'translateX(240%) skewX(-18deg)' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        'holo-pan': {
          '0%,100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        shimmer: 'shimmer 2.4s ease-in-out infinite',
        'spin-slow': 'spin-slow 14s linear infinite',
        'holo-pan': 'holo-pan 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
