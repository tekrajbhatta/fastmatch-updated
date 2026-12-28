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
      colors: {
        ...C,

        // OLD NAMES, on the way out. The pages are being rebuilt in batches
        // (redesign-progress.md); until a page's turn, its old classes show
        // the nearest new colour. Don't use these in new work. Each goes once
        // a search shows nothing uses it (batch 19 at the latest).
        plum: { DEFAULT: C.plum, 50: C.mist, 100: C.lilac.DEFAULT, 200: C['on-plum'].DEFAULT, 700: C.violet.DEFAULT, 900: C.plum, 950: C.plum },
        ink: { ...C.ink, 500: C.ink.soft, 600: C.ink.soft, 900: C.ink.DEFAULT },
        error: { ...C.error, 100: C.error.soft, 700: C.error.DEFAULT },
        match: { 300: C.lime.DEFAULT, 400: C.lime.DEFAULT },
        coral: { DEFAULT: C.error.DEFAULT, 600: C.violet.DEFAULT, 700: C.violet.hover },
        cream: { DEFAULT: C.lilac.DEFAULT, 50: '#FFFFFF', 100: C.mist },
        green: C.lime.DEFAULT,
        'green-dark': C.moss,
      },
      fontFamily: {
        // Plus Jakarta Sans, loaded with next/font in the root layout.
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        // The old headings' font: the same family now. Goes with the old names above.
        display: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      // The design's type scale. Sizes with vw grow with the screen between
      // the phone and desktop designs. Nothing on the site is smaller than
      // text-base (16px), except the note under a price (14px).
      fontSize: {
        h1: ['clamp(46px, 5vw, 72px)', { lineHeight: '1', letterSpacing: '-0.035em', fontWeight: '800' }],
        'h1-lg': ['clamp(48px, 5.8vw, 86px)', { lineHeight: '0.98', letterSpacing: '-0.035em', fontWeight: '800' }], // Contact, the visitors' Upcoming Events
        h2: ['clamp(30px, 3vw, 42px)', { lineHeight: '1.06', letterSpacing: '-0.035em', fontWeight: '800' }],
        'h2-home': ['clamp(34px, 3.8vw, 54px)', { lineHeight: '1.04', letterSpacing: '-0.035em', fontWeight: '800' }],
        'h1-admin': ['38px', { lineHeight: '1.1', letterSpacing: '-0.03em', fontWeight: '800' }],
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
        bubble: '28px', // old name for panel
      },
      boxShadow: {
        card: '0 1px 2px rgba(62, 10, 99, 0.12), 0 14px 36px rgba(62, 10, 99, 0.12)',
        flat: '0 1px 2px rgba(62, 10, 99, 0.12)', // the admin's cards
        float: '0 18px 44px rgba(22, 10, 36, 0.28)', // over a photo or the page
        photo: '0 1px 2px rgba(62, 10, 99, 0.12), 0 14px 36px rgba(62, 10, 99, 0.12)', // old name for card
      },
      // Soft light in a page's top corner, over the colour set with it.
      backgroundImage: {
        chevron: `url("data:image/svg+xml,${encodeURIComponent(chevron)}")`,
        'glow-hero':
          'radial-gradient(52% 72% at 92% 6%, rgba(217, 194, 255, 0.55) 0%, rgba(217, 194, 255, 0) 72%), radial-gradient(38% 52% at 0% 100%, rgba(194, 235, 75, 0.22) 0%, rgba(194, 235, 75, 0) 72%)', // over white: the homepage's top
        'glow-step': 'radial-gradient(90% 74% at 100% 0%, #EFE6FA 0%, rgba(239, 230, 250, 0) 100%)', // over white: a step's card
        glow: 'radial-gradient(48% 90% at 94% 0%, rgba(217, 194, 255, 0.55) 0%, rgba(217, 194, 255, 0) 72%)', // over white: a page's heading
        'glow-form': 'radial-gradient(46% 62% at 98% 0%, rgba(217, 194, 255, 0.55) 0%, rgba(217, 194, 255, 0) 72%)', // over mist: a page with a form panel
        'glow-plum': 'radial-gradient(60% 150% at 100% 0%, rgba(125, 58, 193, 0.6) 0%, rgba(62, 10, 99, 0) 72%)', // over plum: the booked-in ticket
      },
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
