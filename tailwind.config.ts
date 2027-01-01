import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';
import { SITE_PALETTE as C } from './src/lib/brand';

// The arrow of a drop-down, drawn on the <select> itself: the icon set's
// chevron (components/Icon.tsx) turned down, in violet.
const chevron = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${C.violet.DEFAULT}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 9l6.5 6.5L18.5 9"/></svg>`;

const config: Config = {
  content: ['./src/app/**/*.{ts,tsx}', './src/components/**/*.{ts,tsx}'],
  theme: {
    // Tailwind's own, and `desk`: from there the homepage's words and photo sit side by side.
    screens: { sm: '640px', md: '768px', lg: '1024px', desk: '1200px', xl: '1280px', '2xl': '1536px' },
    extend: {
      colors: C,
      fontFamily: {
        // Plus Jakarta Sans, loaded with next/font in the root layout.
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      // The design's type scale. Sizes with vw grow with the screen between
      // the phone and desktop designs. Nothing on the site is smaller than
      // text-base (16px), except the note under a price (14px).
      fontSize: {
        h1: ['clamp(34px, calc(27.9px + 1.57vw), 48px)', { lineHeight: '1.08', letterSpacing: '-0.03em', fontWeight: '800' }],
        'h1-lg': ['clamp(34px, calc(27.9px + 1.57vw), 48px)', { lineHeight: '1.08', letterSpacing: '-0.03em', fontWeight: '800' }], // Contact: the same as h1
        h2: ['clamp(28px, calc(24.5px + 0.9vw), 36px)', { lineHeight: '1.06', letterSpacing: '-0.035em', fontWeight: '800' }],
        'h2-home': ['clamp(30px, calc(24.7px + 1.35vw), 42px)', { lineHeight: '1.04', letterSpacing: '-0.035em', fontWeight: '800' }],
        'h1-admin': ['32px', { lineHeight: '1.15', letterSpacing: '-0.03em', fontWeight: '800' }],
        'h2-admin': ['21px', { lineHeight: '1.25', letterSpacing: '-0.012em', fontWeight: '800' }],
        panel: ['28px', { lineHeight: '1.1', letterSpacing: '-0.012em', fontWeight: '800' }],
        step: ['24px', { lineHeight: '1.2', letterSpacing: '-0.012em', fontWeight: '800' }],
        card: ['22px', { lineHeight: '1.25', letterSpacing: '-0.012em', fontWeight: '800' }],
        title: ['18px', { lineHeight: '1.3', letterSpacing: '-0.006em', fontWeight: '800' }],
        intro: ['18.5px', { lineHeight: '1.55' }],
      },
      // Above and below a section of the homepage or a visitors' page.
      spacing: { section: 'clamp(56px, 6vw, 104px)' },
      borderRadius: {
        field: '14px',
        tile: '16px', // date tiles, notices
        admin: '20px', // the admin's cards and tables
        photo: '22px', // tickets on photos, gallery photos, question boxes
        card: '24px',
        panel: '28px', // form panels, step cards, the booked-in ticket
        hero: '34px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(29, 20, 40, 0.08), 0 14px 36px rgba(29, 20, 40, 0.08)',
        flat: '0 1px 2px rgba(29, 20, 40, 0.08)', // the admin's cards
        step: '0 1px 2px rgba(29, 20, 40, 0.08), 0 18px 44px rgba(29, 20, 40, 0.08)', // the homepage's three steps
        ticket: '0 14px 36px rgba(29, 20, 40, 0.16)', // a plum ticket
        bar: '0 -10px 30px rgba(29, 20, 40, 0.08)', // the bar at the bottom of the screen
        float: '0 18px 44px rgba(22, 10, 36, 0.28)', // over a photo or the page
      },
      backgroundImage: { chevron: `url("data:image/svg+xml,${encodeURIComponent(chevron)}")` },
      // The indeterminate progress bar's sliding stripe (components/Spinner).
      keyframes: {
        indeterminate: {
          '0%': { transform: 'translateX(-110%)' },
          '100%': { transform: 'translateX(260%)' },
        },
      },
      animation: {
        indeterminate: 'indeterminate 1.3s ease-in-out infinite',
      },
    },
  },
  plugins: [
    // `off:` — a button that can't be used now. Not one that's busy: while its
    // work runs it keeps its colour and shows a spinner (aria-busy).
    plugin(({ addVariant }) => addVariant('off', '&:disabled:not([aria-busy="true"])')),
  ],
};

export default config;
