import { createHash } from 'crypto';
import { readFile } from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_MENU, FRANCHISEE_MENU, LEGAL_LINKS } from '@/components/staffMenu';
import { BRAND_TAGLINE } from '@/lib/brand';
import { requireStaff } from '@/lib/staff';

/**
 * GET /admin/ad-maker — Gil's Ad Maker (Nov), for staff: Gil and franchisees
 * (his note: "These should be available to franchisees also"). ?event=<id>
 * starts a new ad for that event, ?ad=<id> opens a saved one, neither starts
 * a general ad. Saved ads are listed on /admin/social-ads (src/lib/socialAd.ts).
 *
 * ad-maker.html beside this file began as the page Gil sent (Nov). In Dec 2026
 * every line became a rich text editor, drawn as styled runs, ads were saved
 * on the site, and the page and its pictures were redrawn to the site's new
 * design. It draws the pictures in the browser, with the fonts in
 * public/fonts and the logos in public/brand; it loads its zip tool from
 * cdnjs. Not in public/ itself, where anyone could open it: its starting
 * points carry Gil's discount codes.
 *
 * A route rather than a page, so leaving it with unsaved changes always asks
 * first (a page's own links wouldn't). The admin's header and footer
 * (components/SiteChrome.tsx) are put in here. Middleware sends a logged-out
 * visitor to log in first.
 */
const FILE = path.join(process.cwd(), 'src/app/admin/ad-maker/ad-maker.html');
const pages = new Map<string, Promise<{ html: Buffer; etag: string }>>();

function load(isAdmin: boolean) {
  const year = new Date().getFullYear();
  const key = `${isAdmin} ${year}`;
  let page = pages.get(key);
  if (!page) {
    page = readFile(FILE, 'utf8').then((file) => {
      const html = Buffer.from(file.replace('<!--header-->', () => header(isAdmin)).replace('<!--footer-->', () => footer(year)));
      return { html, etag: `"${createHash('sha1').update(html).digest('hex')}"` };
    });
    pages.set(key, page);
  }
  return page;
}

const links = (list: { href: string; label: string }[]) => list.map((l) => `<a href="${l.href}">${l.label.replace(/&/g, '&amp;')}</a>`).join('');
const PERSON = '<path d="M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 20.5c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5"/></svg>';

function header(isAdmin: boolean) {
  const menu = isAdmin ? ADMIN_MENU : FRANCHISEE_MENU;
  return `<header class="site">
<div class="in row">
<div class="left"><a class="logo" href="/admin" aria-label="FastMatch, ${BRAND_TAGLINE}: admin dashboard"><picture><source media="(max-width:344px)" srcset="/brand/fastmatch-logo-no-tagline.svg" width="416" height="80"><img src="/brand/fastmatch-logo.svg" alt="" width="416" height="128"></picture></a><span class="tag">Admin</span></div>
<a class="account" href="/account"><span class="disc" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24">${PERSON}</span>My Account</a>
<div class="small"><a class="disc" href="/account" aria-label="My Account"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">${PERSON}</a><button class="burger" type="button" aria-expanded="false" aria-controls="site-menu" aria-label="Menu"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style="stroke-width:1.75"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div>
</div>
<nav class="bar plum" aria-label="Admin"><div class="in${isAdmin ? ' all' : ''}">${links(menu)}</div></nav>
<nav class="menu" id="site-menu" aria-label="Admin" hidden>${links([...menu, { href: '/account', label: 'My Account' }])}</nav>
</header>`;
}

function footer(year: number) {
  return `<footer class="plum"><div class="in"><p>© ${year} FastMatch. ${BRAND_TAGLINE}. Established 1999.</p><nav aria-label="Footer">${links(LEGAL_LINKS)}</nav></div></footer>`;
}

export async function GET(req: NextRequest) {
  // Anyone else goes to the admin, which tells a member it's for staff.
  const staff = await requireStaff(req);
  if (!staff) return NextResponse.redirect(new URL('/admin', req.url));

  const { html, etag } = await load(staff.isAdmin);
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    // Kept by this browser only, and checked with the server each time.
    'Cache-Control': 'private, no-cache',
    ETag: etag,
    'X-Robots-Tag': 'noindex',
  };
  if (req.headers.get('if-none-match') === etag) return new NextResponse(null, { status: 304, headers });
  return new NextResponse(new Uint8Array(html), { headers });
}
