import { shortName } from '@/lib/personName';

// The header's sizes, by audience. Lives outside SiteChrome (a client
// component) so the root layout — a server component — can put the
// --header-h variable on <html> for the first paint.
//
// Each menu collapses into the menu button where it stops fitting on one
// line: the visitors' at 900px, the members' (five longer items) at 1024px,
// and the staff's own bar (Gil's twelve items) at 1190px.
//
// --header-h is what stays on screen while the page scrolls: the bar (78px,
// and 72px from 1024px, where the logo is smaller) and its 1px line, or on a wide staff screen only the 58px menu bar (the
// row with the logo scrolls away). Everything that has to clear the sticky
// header reads it — the homepage hero (100dvh minus the header), sticky
// panels' `top`, and the page's scroll-padding for anchors and keyboard focus.
//
// Full class strings, not interpolated fragments — Tailwind only generates
// classes it can find literally in the source (this folder is in its
// `content` paths; src/lib is not).
export function siteHeaderLayout(isLoggedIn: boolean, isStaff: boolean) {
  return isStaff
    ? {
        headerH: '[--header-h:79px] lg:[--header-h:73px] min-[1190px]:[--header-h:58px]',
        header: 'border-b min-[1190px]:-top-[72px] min-[1190px]:border-b-0 min-[1190px]:has-[:focus-visible]:top-0',
        nav: 'hidden min-[1190px]:flex',
        burger: 'min-[1190px]:hidden',
        links: '',
      }
    : isLoggedIn
      ? { headerH: '[--header-h:79px] lg:[--header-h:73px]', header: 'border-b', nav: 'hidden lg:flex', burger: 'lg:hidden', links: 'px-2.5 min-[1120px]:px-4' }
      : { headerH: '[--header-h:79px] lg:[--header-h:73px]', header: 'border-b', nav: 'hidden min-[900px]:flex', burger: 'min-[900px]:hidden', links: 'px-3 min-[960px]:px-4' };
}

/** "Anna Smith" -> "AS", for the header's My Account button. */
export function initialsOf(name: string): string {
  return shortName(name).split(' ').map((word) => word.match(/\p{L}/u)?.[0] ?? '').join('').toUpperCase();
}
