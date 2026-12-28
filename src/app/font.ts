import { Plus_Jakarta_Sans } from 'next/font/google';

// Self-hosted by next/font (downloaded once at build time), so there's no
// request to Google from the visitor's browser and no layout shift when the
// font arrives. One family for everything, text and headings.
export const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
