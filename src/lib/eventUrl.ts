/**
 * A public event's web address (Dec 2026): "/events/speed-dating-35-to-50-sydney-34",
 * its type, ages and city, then its number. Only the number finds the event;
 * the words are for people and search engines, so nothing is stored, and an
 * address with old words (or the long id these pages used before) goes on to
 * the current one (src/app/events/[eventId]/page.tsx).
 *
 * A draft or hidden event keeps its long id: numbers can be guessed, so one
 * must never lead to an event that isn't public.
 *
 * No Prisma import: the blast forms use it in the browser. Admin pages, the
 * API, check-in and booked pages all stay on the id.
 */
export interface EventForUrl {
  id: string; number: number; draft: boolean; visibility: string;
  ageMin: number; ageMax: number; theme: { name: string }; city: { name: string };
}

/** "Blondes & Redheads speed dating" → "blondes-and-redheads-speed-dating". */
const slugify = (s: string) =>
  s.normalize('NFKD').replace(/[̀-ͯ'’]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** The path of an event's own page. */
export function eventPath(e: EventForUrl): string {
  if (e.draft || e.visibility !== 'PUBLIC') return `/events/${e.id}`;
  return `/events/${slugify(`${e.theme.name} ${e.ageMin} to ${e.ageMax} ${e.city.name}`)}-${e.number}`;
}

/** The event number an address ends with ("…-sydney-34" → 34), or null: an id has no hyphens. */
export function eventNumberInSlug(slug: string): number | null {
  const m = /-(\d{1,9})$/.exec(slug);
  return m ? Number(m[1]) : null;
}
