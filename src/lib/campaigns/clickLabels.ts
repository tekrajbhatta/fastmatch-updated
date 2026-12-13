/**
 * How a tracked blast link is named in the admin (src/lib/blastLinks.ts):
 * an event page by the event's name, other pages by where they are.
 *
 * No Prisma import: the blast form uses it in the browser too.
 */
import { eventNumberInSlug } from '../eventUrl';

/** The event a link to an event's own page goes to: its number (/events/…-34) or, before Dec 2026, its id (/events/<id>). */
export function eventInLink(url: string): { id?: string; number?: number } | null {
  try {
    const m = /^\/events\/([^/]+)\/?$/.exec(new URL(url).pathname);
    if (!m) return null;
    const slug = decodeURIComponent(m[1]);
    const number = eventNumberInSlug(slug);
    return number === null ? { id: slug } : { number };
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
