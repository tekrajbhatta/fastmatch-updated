'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { BRAND_TAGLINE } from '@/lib/brand';
import { Icon } from '@/components/Icon';
import PageErrorBoundary from '@/components/PageErrorBoundary';
import { siteHeaderLayout } from '@/components/siteHeaderLayout';

// Header, footer and page frame for every route.
//
// WHICH NAV IS SHOWN DEPENDS ON WHO IS ASKING, NOT WHICH PAGE THEY ARE ON.
// This used to be decided by pathname — a hardcoded list of "marketing"
// paths got the public nav and everything else got the member nav. That was
// wrong in both directions: a logged-out visitor browsing /events or /contact
// was shown the member links (links that only 401 for
// them), and the public pages were unreachable from the member nav.
// `isLoggedIn` is resolved in the root layout, server-side, so the correct
// nav is in the very first HTML response.
//
// Member-facing pages run edge to edge, so each one lays out its own
// container (see components/site).

// Gil and the franchisees get a wider header and footer than the rest of the
// site, the same width as the admin's pages (admin/layout.tsx), wherever they
// are: the admin's menu needs the room.
const STAFF_CONTAINER = 'max-w-[1440px] px-[clamp(20px,2.8vw,40px)]';
const SITE_CONTAINER = 'max-w-[1440px] px-[clamp(20px,5.5vw,80px)]';

interface NavLink { href: string; label: string }

const MY_ACCOUNT: NavLink = { href: '/account', label: 'My Account' };

export default function SiteChrome({
  children,
  isLoggedIn,
  isAdmin,
  isFranchisee = false,
  initials = '',
}: {
  children: React.ReactNode;
  isLoggedIn: boolean;
  /** The VIEWER is an admin — distinct from isAdminRoute below, which is
      about which page is being shown. An admin keeps the admin nav
      everywhere, including on the public homepage. */
  isAdmin: boolean;
  /** The viewer is a franchisee (src/lib/franchise.ts): staff too, with
      their part of the admin's menu. */
  isFranchisee?: boolean;
  /** The member's, for their My Account button. */
  initials?: string;
}) {
  // Gil or a franchisee: the admin's header, footer and logo link.
  const isStaff = isAdmin || isFranchisee;
  const pathname = usePathname() ?? '';
  const isAdminRoute = pathname.startsWith('/admin');
  const [mobileOpen, setMobileOpen] = useState(false);
  const header = useRef<HTMLElement>(null);

  // Following a link from the open menu lands on a new page with the menu
  // shut. Escape, or a tap on the page below it, closes it without choosing
  // anything.
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileOpen(false); };
    const onTap = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) setMobileOpen(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onTap);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onTap);
    };
  }, [mobileOpen]);

  // Three audiences, one header. The admin nav lives here rather than in
  // admin/layout.tsx so it travels with the admin onto every page — an admin
  // who clicked the logo through to the homepage previously got the member
  // menu and had to type /admin to get back.
  //
  // My Account isn't in these lists: it has its own button at the right, and
  // closes the list in the phone menu.
  const navLinks: NavLink[] = isAdmin
    ? [
        // Gil's order. (The dashboard has them in the design's groups.)
        { href: '/admin', label: 'Dashboard' },
        { href: '/admin/events', label: 'Events' },
        { href: '/admin/blasts', label: 'Blasts' },
        { href: '/admin/members', label: 'Members' },
        { href: '/admin/venues', label: 'Venues' },
        { href: '/admin/discounts', label: 'Discount codes' },
        { href: '/admin/affiliates', label: 'Affiliates' },
        { href: '/admin/franchises', label: 'Franchises' },
        { href: '/admin/event-types', label: 'Event Types' },
        { href: '/admin/seo', label: 'SEO' },
        { href: '/admin/feedback', label: 'Member Feedback' },
        { href: '/admin/reports', label: 'Reports' },
      ]
    : isFranchisee
      ? [
          // Gil's list for franchisees (Nov), in his menu's order, plus
          // Members to search (his answer 3).
          { href: '/admin', label: 'Dashboard' },
          { href: '/admin/events', label: 'Events' },
          { href: '/admin/members', label: 'Members' },
          { href: '/admin/venues', label: 'Venues' },
          { href: '/admin/discounts', label: 'Discount codes' },
          { href: '/admin/reports', label: 'Reports' },
        ]
    : isLoggedIn
      ? [
          // Gil's names, from the old site's "My FastMatch" menu.
          { href: '/events', label: 'Upcoming Events' },
          { href: '/matches', label: 'My Match History' },
          { href: '/feedback', label: 'Feedback' },
          { href: '/tell-a-friend', label: 'Tell A Friend' },
        ]
      : [
          { href: '/events', label: 'Upcoming Events' },
          { href: '/how-speed-dating-works', label: 'How it works' },
          { href: '/contact', label: 'Contact' },
          { href: '/login', label: 'Log In' },
        ];

  // The dashboard is the prefix of every admin path, so it only counts as
  // the current page when it IS the page; everything else also covers the
  // pages beneath it (an event's page sits under Upcoming Events).
  const isCurrent = (href: string) =>
    href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const current = (href: string) => (isCurrent(href) ? 'page' as const : undefined);

  const container = isStaff ? STAFF_CONTAINER : SITE_CONTAINER;
  const closeMobile = () => setMobileOpen(false);

  // Breakpoints and sizes for this audience's header (see siteHeaderLayout).
  const bp = siteHeaderLayout(isLoggedIn, isStaff);

  // A menu item: a pill, lilac on the current page.
  const pill = (href: string) =>
    `min-h-[44px] items-center whitespace-nowrap rounded-full text-base leading-none transition-colors hover:bg-lilac focus-ring ${
      isCurrent(href) ? 'bg-lilac font-bold text-plum' : 'font-semibold text-ink'
    }`;
  const signUp = 'items-center whitespace-nowrap rounded-full bg-violet text-base font-bold leading-none text-white transition-colors hover:bg-violet-hover active:bg-violet-press focus-ring';
  // The violet disc of the My Account button: a member's initials, or a
  // person for staff.
  const accountMark = (size: string, iconSize: number) => (
    <span aria-hidden="true" className={`flex flex-none items-center justify-center rounded-full bg-violet font-extrabold leading-none text-white ${size}`}>
      {!isStaff && initials ? initials : <Icon name="user" size={iconSize} strokeWidth={2.1} />}
    </span>
  );

  return (
    <>
      {/* Sticky on every page, so the menu is always one tap away; on a wide
          staff screen the menu bar stays and the row with the logo scrolls
          away (siteHeaderLayout). print:hidden — printed reports are just
          the report. */}
      <header ref={header} className={`sticky top-0 z-40 border-line bg-white print:hidden ${bp.header}`}>
        <div className={`mx-auto flex min-h-[78px] items-center justify-between gap-4 ${container}`}>
          <div className="flex min-w-0 items-center gap-[18px]">
            {/* The homepage for visitors and members. The logo used to point at
                /events, which sent a logged-out visitor into the app rather
                than to the page that explains what FastMatch is; for members
                their events are still one click away via the nav. An admin's
                home is the dashboard, so their logo goes there. */}
            <Link
              href={isStaff ? '/admin' : '/'}
              aria-label={`FastMatch, ${BRAND_TAGLINE}: ${isStaff ? 'admin dashboard' : 'home page'}`}
              className="flex min-h-[44px] items-center rounded-md focus-ring"
            >
              <Image src="/brand/fastmatch-logo.svg" alt="" width={532} height={153} priority className="mt-1 h-auto w-[min(191.5px,calc(44.2vw-1px))]" />
            </Link>
            {isStaff && (
              <span className="hidden rounded-full bg-lilac px-[13px] py-2 text-base font-extrabold leading-none text-plum sm:block">Admin</span>
            )}
          </div>

          {isStaff ? (
            <Link href={MY_ACCOUNT.href} aria-current={current(MY_ACCOUNT.href)} className={`${bp.nav} ${pill(MY_ACCOUNT.href)} gap-[9px] border-[1.5px] border-field pl-[5px] pr-4`}>
              {accountMark('h-8 w-8', 18)}
              {MY_ACCOUNT.label}
            </Link>
          ) : (
            <nav aria-label="Main" className={`${bp.nav} items-center gap-1`}>
              {navLinks.map((l) => (
                <Link key={l.href} href={l.href} aria-current={current(l.href)} className={`inline-flex ${pill(l.href)} ${bp.links}`}>
                  {l.label}
                </Link>
              ))}
              {isLoggedIn ? (
                <Link href={MY_ACCOUNT.href} aria-current={current(MY_ACCOUNT.href)} className={`ml-1 inline-flex ${pill(MY_ACCOUNT.href)} gap-[9px] border-[1.5px] border-field pl-[5px] pr-4`}>
                  {accountMark('h-8 w-8 text-base tracking-[-0.02em]', 18)}
                  {MY_ACCOUNT.label}
                </Link>
              ) : (
                <Link href="/register" aria-current={current('/register')} className={`ml-1 inline-flex min-h-[44px] px-[22px] ${signUp}`}>Sign Up</Link>
              )}
            </nav>
          )}

          <div className={`${bp.burger} flex items-center gap-2`}>
            {isLoggedIn ? (
              <Link href={MY_ACCOUNT.href} aria-label={MY_ACCOUNT.label} aria-current={current(MY_ACCOUNT.href)} className="flex rounded-full focus-ring">
                {accountMark('h-11 w-11 text-[17px]', 22)}
              </Link>
            ) : (
              <Link href="/register" aria-current={current('/register')} className={`inline-flex min-h-[44px] px-[clamp(12px,calc(23vw-67.8px),22px)] ${signUp}`}>Sign Up</Link>
            )}
            <button
              type="button"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-full border-[1.5px] border-field text-ink transition-colors hover:bg-lilac focus-ring"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="site-menu"
              aria-label="Menu"
            >
              <Icon name={mobileOpen ? 'close' : 'menu'} size={22} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {isStaff && (
          <nav aria-label="Admin" className={`${bp.nav} bg-plum`}>
            <div className={`mx-auto flex min-h-[58px] w-full items-center gap-0.5 ${isAdmin ? 'justify-between' : ''} ${container}`}>
              {navLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={current(l.href)}
                  className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-[clamp(7px,calc(3.75vw-38.4px),13px)] text-base leading-none transition-colors focus-ring-on-dark ${
                    isCurrent(l.href) ? 'bg-lime font-extrabold text-plum' : 'font-semibold text-white hover:bg-white/[.12]'
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </nav>
        )}

        {/* The phone's menu, over the page. It scrolls by itself when the
            staff's thirteen links are taller than the screen. */}
        {mobileOpen && (
          <nav
            id="site-menu"
            aria-label={isStaff ? 'Admin' : 'Main'}
            className={`${bp.burger} absolute inset-x-0 top-full flex max-h-[calc(100dvh-var(--header-h))] flex-col overflow-y-auto overscroll-contain border-y border-line bg-white px-[clamp(20px,5.5vw,80px)] pb-5 pt-1 shadow-[0_24px_32px_-12px_rgba(22,10,36,0.25)]`}
          >
            {[...navLinks, ...(isLoggedIn ? [MY_ACCOUNT] : [])].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={closeMobile}
                aria-current={current(l.href)}
                className={`flex flex-none items-center border-b border-line font-extrabold leading-none tracking-[-0.012em] text-ink transition-colors hover:text-violet focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-violet aria-[current=page]:text-violet ${
                  isStaff ? 'min-h-[52px] text-[20px]' : 'min-h-[58px] text-[26px]'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      {/* flex-1 makes the content area absorb any leftover viewport height, so
          the footer below it sits at the bottom of the screen rather than
          immediately under short content. The admin's pages sit on the pale
          mist background, in admin/layout.tsx's own container.
          On the homepage it has no box of its own (contents): its sections
          sit in the body's column, so its lime bar can go above the header
          (TopBar in app/page.tsx). */}
      <main className={pathname === '/' ? 'contents' : `flex flex-1 flex-col ${isAdminRoute ? 'bg-mist print:bg-white' : ''}`}>
        <PageErrorBoundary address={pathname}>{children}</PageErrorBoundary>
      </main>

      <SiteFooter isLoggedIn={isLoggedIn} isStaff={isStaff} container={container} />
    </>
  );
}

// Shared by the public/member pages and the admin pages, so the two can't
// drift apart. It carries the Terms and Privacy links, which have to stay
// reachable from anywhere.
function SiteFooter({
  isLoggedIn,
  isStaff,
  container,
}: {
  isLoggedIn: boolean;
  isStaff: boolean;
  container: string;
}) {
  const links: NavLink[] = [
    // Staff get no navigation repeated down here: all of theirs is in the
    // header on every page. What the footer uniquely carries is Contact and
    // the two legal pages.
    ...(isStaff ? [] : [
      { href: '/events', label: 'Upcoming Events' },
      ...(isLoggedIn ? [
        { href: '/matches', label: 'My Match History' },
        { href: '/feedback', label: 'Feedback' },
        { href: '/tell-a-friend', label: 'Tell A Friend' },
        MY_ACCOUNT,
      ] : []),
      // From every page, so search engines find them too.
      { href: '/how-speed-dating-works', label: 'How Speed Dating Works' },
      { href: '/speed-dating-over-40s-sydney', label: 'Over 40s & 50s' },
      { href: '/about', label: 'About' },
    ]),
    { href: '/contact', label: 'Contact' },
    { href: '/terms', label: 'Terms & Conditions' },
    { href: '/privacy', label: 'Privacy Policy' },
  ];
  const nav = (
    <nav aria-label="Footer" className="flex flex-wrap gap-1">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-base font-semibold leading-none text-white transition-colors hover:bg-white/[.12] focus-ring-on-dark">
          {l.label}
        </Link>
      ))}
    </nav>
  );
  const smallPrint = `© ${new Date().getFullYear()} FastMatch. ${BRAND_TAGLINE}. Established 1999.`;

  // One row for staff, as on the rest of their pages.
  if (isStaff) {
    return (
      <footer className="mt-auto bg-plum print:hidden">
        <div className={`mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-[22px] ${container}`}>
          <p className="text-base text-on-plum-faint">{smallPrint}</p>
          {nav}
        </div>
      </footer>
    );
  }
  return (
    <footer className="mt-auto bg-plum print:hidden">
      <div className={`mx-auto flex flex-col gap-7 pb-10 pt-14 ${container}`}>
        <div className="flex flex-wrap items-center justify-between gap-5">
          <Link href="/" aria-label="FastMatch: home page" className="inline-flex min-h-[44px] items-center rounded-md focus-ring-on-dark">
            <Image src="/brand/fastmatch-logo-no-tagline-on-dark.svg" alt="" width={532} height={90} className="h-auto w-[149px]" />
          </Link>
          {nav}
        </div>
        <p className="border-t border-white/[.16] pt-6 text-base text-on-plum-faint">{smallPrint}</p>
      </div>
    </footer>
  );
}
