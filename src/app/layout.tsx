import type { Metadata } from 'next';
import { Bricolage_Grotesque, Figtree } from 'next/font/google';
import { BRAND_TAGLINE } from '@/lib/brand';
import { getCurrentMember } from '@/lib/auth';
import { toCurrentEventAddress } from '@/lib/eventAddress';
import { SITE_TITLE_TEMPLATE } from '@/lib/pageTitles';
import SiteChrome from '@/components/SiteChrome';
import MetaPixel from '@/components/MetaPixel';
import { validPixelId } from '@/lib/metaPixel';
import { siteHeaderLayout } from '@/components/siteHeaderLayout';
import './globals.css';

// Self-hosted by next/font (downloaded once at build time), so there's no
// request to Google from the visitor's browser and no layout shift when the
// fonts arrive. Figtree is the text face; Bricolage Grotesque is headings only.
const figtree = Figtree({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  // Each page names itself in the browser tab ("Log in | FastMatch"); the
  // home page keeps the site's own title. The tab icon is the logo's "f"
  // (src/app/icon.png, apple-icon.png and favicon.ico).
  title: { default: 'FastMatch - Speed Dating Sydney', template: SITE_TITLE_TEMPLATE },
  description: BRAND_TAGLINE,
};

// Resolved here, in a server component, rather than fetched by the client:
// the header must be correct on first paint. Fetching /api/auth/me from
// SiteChrome would render the logged-out nav, then visibly swap it — and a
// logged-in member would watch "My Account" flicker into "Sign Up".
//
// Reading the session cookie opts every route into dynamic rendering, so the
// pages that used to be statically prerendered (including "/") are now
// rendered per request. That is the necessary cost of a header that depends
// on who is asking; only a boolean crosses into the client bundle, never the
// member record.
// Read when each page is asked for, so the server's .env sets it (a restart,
// no rebuild): a name in a variable is never built into the code.
const readEnv = (name: string) => process.env[name];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await toCurrentEventAddress();
  const member = await getCurrentMember();

  return (
    <html lang="en" className={`${figtree.variable} ${bricolage.variable} ${siteHeaderLayout(member !== null, (member?.isAdmin || member?.isFranchisee) ?? false).headerH}`}>
      {/*
        suppressHydrationWarning: browser extensions (Grammarly, password
        managers, some ad blockers) inject attributes onto <body> before React
        hydrates — e.g. data-gr-ext-installed, data-new-gr-c-s-check-loaded —
        which React reports as a server/client mismatch. The attributes come
        from the user's browser, not from this app, so there is nothing to fix
        in the markup itself.

        This only suppresses warnings for THIS element's own attributes (React
        applies it one level deep), so genuine hydration bugs in the page
        content below still surface normally.
      */}
      {/*
        flex-col + a flex-1 content area (see SiteChrome) is what keeps the
        footer at the bottom of the viewport on short pages. Without it a page
        with little content — an empty events list, the login form — left the
        footer floating mid-screen with a band of background below it.
        The body's minimum height (100dvh, with a 100vh fallback) is set in
        globals.css: as two utility classes, Tailwind emits min-h-dvh BEFORE
        min-h-screen, so the fallback would always win.
      */}
      <body suppressHydrationWarning className="flex flex-col bg-cream-50 font-sans">
        {/*
          The member header and its max-w-5xl <main> used to live here, which
          wrapped EVERY route including /admin — showing the member nav above
          the admin nav, and nesting admin's own max-w-[1400px] container
          inside a 1024px one. SiteChrome renders them only on member routes.
        */}
        <SiteChrome isLoggedIn={member !== null} isAdmin={member?.isAdmin ?? false} isFranchisee={member?.isFranchisee ?? false}>
          {children}
        </SiteChrome>
        {/* The Meta Pixel, on the pages that allow it (src/lib/metaPixel.ts); nothing without an id. */}
        <MetaPixel pixelId={validPixelId(readEnv('NEXT_PUBLIC_META_PIXEL_ID'))} />
      </body>
    </html>
  );
}
