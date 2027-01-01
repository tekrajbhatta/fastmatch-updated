import { AGE_PAGES } from './agePages';

/**
 * The Meta Pixel (Dec 2026, Gil): tells Meta which public pages are visited
 * (PageView) and when a member books, from the booked page (Purchase, or
 * CompleteRegistration for a free booking), so his Facebook and Instagram ads
 * can aim at people likely to book.
 *
 * Only on the pages in PIXEL_PAGES: the public ones and the booking's own.
 * Never on the admin, members' own pages (their details, their matches) or
 * the pages reached from emailed links (their addresses carry tokens).
 *
 * Nothing about the person is sent: no name, email or mobile. Meta's
 * "automatic configuration" (button texts and page details it reads itself)
 * is switched off, and so is its own PageView on every address change: ours
 * are sent only for the pages here. Meta's "Automatic advanced matching"
 * (reading emails and phone numbers typed into forms) is a setting in Events
 * Manager, and must stay off.
 *
 * The pixel's id comes from NEXT_PUBLIC_META_PIXEL_ID, read by the root
 * layout when a page is asked for (src/app/layout.tsx): without it, nothing
 * loads. Browser only.
 */

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[]; push: Fbq; loaded: boolean; version: string; disablePushState?: boolean; allowDuplicatePageViews?: boolean;
};
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq }
}

/** A pixel id as Meta gives it: digits only. Anything else loads nothing. */
export const validPixelId = (id: string | null | undefined): string | null => (id && /^\d{5,20}$/.test(id.trim()) ? id.trim() : null);

/** The public pages, and an event's page and its booking confirmation (not its check-in). */
const PIXEL_PAGES = [
  '/', '/events', '/how-speed-dating-works', ...AGE_PAGES.map((p) => p.path), '/about', '/contact', '/privacy', '/terms', '/login', '/register',
];
export function pixelAllowedOn(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return PIXEL_PAGES.includes(path) || /^\/events\/[^/]+(\/booked)?$/.test(path);
}

let loadedId: string | null = null;

/** Meta's base code, once per visit: the queue that holds calls until fbevents.js has loaded, then the script. */
export function loadMetaPixel(id: string): void {
  if (loadedId) return;
  loadedId = id;
  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    } as Fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    window.fbq = fbq;
    if (!window._fbq) window._fbq = fbq;
  }
  // Our own PageViews, for the pages above only: Meta's would follow every
  // address change, the admin and members' pages included.
  window.fbq.disablePushState = true;
  // Without it, Meta's script sends only the first PageView after a full
  // page load, so pages opened by following a link inside the site went
  // uncounted. Ours are sent once per page (src/components/MetaPixel.tsx).
  window.fbq.allowDuplicatePageViews = true;
  window.fbq('set', 'autoConfig', false, id);
  window.fbq('init', id);
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(script);
}

/** Whether the pixel is on for this visit (there's an id, and a page that allows it has loaded it). */
export const pixelLoaded = (): boolean => loadedId !== null && typeof window.fbq === 'function';

export function trackPageView(): void {
  if (pixelLoaded()) window.fbq!('track', 'PageView');
}

/**
 * What a confirmed booking is sent as (the user, 18 Dec): Purchase with what
 * was paid, or CompleteRegistration with no value when nothing was (a 100%
 * discount code). Either way the booking's id is the event id, so the same
 * booking sent later from the server (Conversions API) counts once.
 */
export function bookingPixelEvent(b: { bookingId: string; value: number }):
  | ['Purchase', { value: number; currency: 'AUD' }, { eventID: string }]
  | ['CompleteRegistration', Record<string, never>, { eventID: string }] {
  return b.value > 0
    ? ['Purchase', { value: b.value, currency: 'AUD' }, { eventID: b.bookingId }]
    : ['CompleteRegistration', {}, { eventID: b.bookingId }];
}

/**
 * The booked page, once the booking is confirmed: asks the site whether this
 * booking is still to be reported (src/lib/pixelPurchase.ts: once per booking,
 * whatever device or however often the page is opened), and if so sends it
 * (bookingPixelEvent).
 */
export async function reportBookingPurchase(eventId: string): Promise<void> {
  if (!pixelLoaded()) return;
  const res = await fetch(`/api/events/${eventId}/my-booking/purchase`, { method: 'POST' }).catch(() => null);
  const data = res?.ok ? await res.json().catch(() => null) : null;
  const p = data?.purchase;
  if (!p || typeof p.bookingId !== 'string' || typeof p.value !== 'number') return;
  window.fbq!('track', ...bookingPixelEvent(p));
}
