/**
 * How a tracked blast link is named in the admin (src/lib/blastLinks.ts):
 * an event page by the event's name, other pages by where they are.
 *
 * No imports: the blast and member pages use it in the browser too.
 */

/** The event id in a link to an event's own page (/events/<id>), or null. */
export function eventIdInLink(url: string): string | null {
  try {
    const m = /^\/events\/([^/]+)\/?$/.exec(new URL(url).pathname);
    return m ? decodeURIComponent(m[1]) : null;
  } catch {
    return null;
  }
}

/** "Book Now: 28-40 years, 11 Dec 2026", "Events page", "/contact". */
export function linkLabel(url: string, event?: { name: string; date: string } | null): string {
  if (event) return `${event.name}, ${event.date}`;
  let u: URL;
  try { u = new URL(url); } catch { return url; }
  const path = u.pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return 'Home page';
  if (path === '/events') return 'Events page';
  return `${path}${u.search}`;
}
