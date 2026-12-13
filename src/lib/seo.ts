import { z } from 'zod';
import { timeZoneForCity } from './timezone';
import { wallTimeIn } from './zonedTime';
import { eventTitle } from './pageTitles';
import { eventDescription, eventPhoto } from './eventFallbacks';
import { eventPath, type EventForUrl } from './eventUrl';

/**
 * What search engines and shared links show for the public pages (Dec 2026):
 * the admin's own wording (/admin/seo, and "SEO" on the event form), or the
 * wording here when a field is blank.
 *
 * No Prisma import: the admin screens use it in the browser. Reading the
 * saved wording is in src/lib/seoMetadata.ts.
 */

export interface SeoFields { metaTitle: string | null; metaDescription: string | null; keywords: string | null }
export const SEO_FIELDS = ['metaTitle', 'metaDescription', 'keywords'] as const;
export const SEO_MAX = { metaTitle: 190, metaDescription: 500, keywords: 1000 } as const;

const seoText = (max: number) =>
  z.string().max(max, `Please keep this under ${max} characters.`).nullable().optional()
    // One line, and nothing typed means "use the built-in wording".
    .transform((v) => v?.replace(/\s+/g, ' ').trim() || null);
/** zod fields for the three boxes (event form and /admin/seo). */
export const seoShape = {
  metaTitle: seoText(SEO_MAX.metaTitle),
  metaDescription: seoText(SEO_MAX.metaDescription),
  keywords: seoText(SEO_MAX.keywords),
};

type PageWording = { label: string; path: string } & { [K in keyof SeoFields]: string };

/** The public pages whose wording can be edited, with what each shows until it is. */
export const PAGE_SEO = {
  home: {
    label: 'Homepage', path: '/',
    metaTitle: "FastMatch | Speed Dating Sydney & Australia's Original Singles Events",
    metaDescription: "Meet real people face to face with FastMatch, Australia's original speed dating pioneer since 1999. Book fun Sydney speed dating & singles events today.",
    keywords: 'Fastmatch, Fastmatch dating, Fastmatch Australia, speed dating Sydney, singles events Sydney, speed dating Australia, speed dating Melbourne, speed dating Brisbane, speed dating Adelaide, speed dating Perth',
  },
  events: {
    label: 'Upcoming Events', path: '/events',
    metaTitle: 'Upcoming Speed Dating & Singles Events in Sydney | FastMatch',
    metaDescription: 'Browse upcoming FastMatch speed dating and singles events in Sydney and across Australia. Find your age group, book online, and meet singles face to face.',
    keywords: 'upcoming speed dating Sydney, singles events in Sydney, Fastmatch events, Sydney speed dating near me, singles nights Sydney, singles events Melbourne, Brisbane, Adelaide, Perth',
  },
  contact: {
    label: 'Contact', path: '/contact',
    metaTitle: 'Contact FastMatch | Speed Dating & Singles Events Australia',
    metaDescription: 'Have a question about our Sydney speed dating events, bookings, or franchises across Australia? Get in touch with the FastMatch team.',
    keywords: 'contact Fastmatch, Fastmatch Sydney, Fastmatch Australia, speed dating enquiries',
  },
  privacy: {
    label: 'Privacy Policy', path: '/privacy',
    metaTitle: 'Privacy Policy | FastMatch Australia',
    metaDescription: 'Read how FastMatch collects, uses, and protects your personal information and match details under the Australian Privacy Principles.',
    keywords: 'Fastmatch privacy policy, Fastmatch Australia',
  },
  terms: {
    label: 'Terms & Conditions', path: '/terms',
    metaTitle: 'Terms & Conditions | FastMatch Australia',
    metaDescription: "Review FastMatch's terms and conditions for speed dating and singles event bookings, cancellations, refunds, and match privacy.",
    keywords: 'Fastmatch terms and conditions, Fastmatch booking policy',
  },
} satisfies Record<string, PageWording>;
export type PageKey = keyof typeof PAGE_SEO;
export const PAGE_KEYS = Object.keys(PAGE_SEO) as PageKey[];

/** The saved wording, each blank field filled from `fallback`. */
export function withFallback(saved: Partial<SeoFields> | null | undefined, fallback: { [K in keyof SeoFields]: string }): { [K in keyof SeoFields]: string } {
  return {
    metaTitle: saved?.metaTitle?.trim() || fallback.metaTitle,
    metaDescription: saved?.metaDescription?.trim() || fallback.metaDescription,
    keywords: saved?.keywords?.trim() || fallback.keywords,
  };
}

export interface SeoEvent {
  theme: { name: string }; city: { name: string }; venue: { name: string };
  ageMin: number; ageMax: number; startsAt: Date | string;
}

/** "Blondes and Redheads speed dating" → "Blondes and Redheads Speed Dating". */
function titleCase(s: string): string {
  return s.trim().split(/\s+/).map((w, i) => (i > 0 && /^(a|an|and|at|for|in|of|on|or|the|to|with)$/i.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
}

/**
 * An event's wording when the admin hasn't written any: "Speed Dating 35 to
 * 50 Years in Sydney | FastMatch". From its type and ages rather than its
 * name, which is usually just the ages typed several ways.
 */
export function autoEventSeo(e: SeoEvent): { [K in keyof SeoFields]: string } {
  const type = titleCase(e.theme.name);
  const city = e.city.name.trim();
  const ages = `${e.ageMin} to ${e.ageMax}`;
  // No commas, whichever way this Node writes it: autoSeoUpdates compares it.
  const date = new Date(e.startsAt)
    .toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: timeZoneForCity(city) })
    .replace(/,/g, '');
  return {
    metaTitle: `${type} ${ages} Years in ${city} | FastMatch`,
    metaDescription: `Join FastMatch for ${type} in ${city} at ${e.venue.name.trim()} on ${date}. Meet local singles aged ${ages} face to face. Book your spot online today.`,
    keywords: `speed dating ${city}, singles events in ${city}, ${ages} speed dating ${city}, Fastmatch ${city}, Fastmatch dating`,
  };
}

/**
 * After an event is edited: new wording for any field that still holds the
 * made-up wording from before the edit (the seed script saves it), so a new
 * date or venue never leaves the old one showing in Google. The admin's own
 * wording is left alone.
 */
export function autoSeoUpdates(before: SeoEvent, after: SeoEvent & SeoFields): Partial<SeoFields> {
  const was = autoEventSeo(before);
  const now = autoEventSeo(after);
  const updates: Partial<SeoFields> = {};
  for (const f of SEO_FIELDS) if (after[f] === was[f] && now[f] !== was[f]) updates[f] = now[f];
  return updates;
}

/** A page's or picture's full address on this site ("/events" → "https://fastmatch.com.au/events"). Server only (APP_URL). */
export function siteUrl(path: string): string {
  return /^https?:\/\//i.test(path) ? path : `${(process.env.APP_URL ?? '').replace(/\/+$/, '')}${path}`;
}

/** Search engines' "Organization" details, on the homepage. The old site wrote the name as two words. */
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'FastMatch',
    alternateName: ['Fast Match', 'Fastmatch'],
    url: siteUrl('/'),
    logo: siteUrl('/logo.png'),
    description: PAGE_SEO.home.metaDescription,
    slogan: 'Connecting People Face to Face',
    foundingDate: '1999',
    areaServed: { '@type': 'Country', name: 'Australia' },
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', url: siteUrl('/contact'), areaServed: 'AU' },
  };
}

/** "2027-01-19T19:00:00+11:00": the start on the event city's own clock, as Google asks for it. */
function startWithOffset(at: Date, timeZone: string): string {
  const wall = wallTimeIn(at, timeZone);
  const minutes = Math.round((Date.parse(`${wall}:00Z`) - Math.floor(at.getTime() / 60_000) * 60_000) / 60_000);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${wall}:00${minutes < 0 ? '-' : '+'}${two(Math.floor(Math.abs(minutes) / 60))}:${two(Math.abs(minutes) % 60)}`;
}

/**
 * Search engines' "Event" details (date, venue, price, city), on an event's
 * page. Only what the page itself shows. Tickets are listed only while it can
 * be booked.
 */
export function eventJsonLd(
  e: SeoEvent & EventForUrl & {
    name: string; description: string | null; photoUrl: string | null; cost: unknown;
    venue: { name: string; address: string | null; imageUrl: string | null; description: string | null };
  },
  state: { availability: 'open' | 'finished' | 'cancelled' | 'not-open'; soldOut: boolean },
) {
  const url = siteUrl(eventPath(e));
  const photo = eventPhoto(e);
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: eventTitle(e),
    description: eventDescription(e) ?? autoEventSeo(e).metaDescription,
    startDate: startWithOffset(new Date(e.startsAt), timeZoneForCity(e.city.name)),
    eventStatus: `https://schema.org/${state.availability === 'cancelled' ? 'EventCancelled' : 'EventScheduled'}`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    url,
    ...(photo ? { image: [siteUrl(photo)] } : {}),
    location: {
      '@type': 'Place',
      name: e.venue.name,
      address: {
        '@type': 'PostalAddress',
        ...(e.venue.address ? { streetAddress: e.venue.address } : {}),
        addressLocality: e.city.name,
        addressCountry: 'AU',
      },
    },
    ...(state.availability === 'open'
      ? { offers: { '@type': 'Offer', url, price: Number(e.cost).toFixed(2), priceCurrency: 'AUD', availability: `https://schema.org/${state.soldOut ? 'SoldOut' : 'InStock'}` } }
      : {}),
    organizer: { '@type': 'Organization', name: 'FastMatch', url: siteUrl('/') },
  };
}

/** JSON for a script tag: "<" written so text typed by an admin can never close the tag. */
export const jsonLdText = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');
