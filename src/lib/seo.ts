import { z } from 'zod';
import { timeZoneForCity } from './timezone';
import { wallTimeIn } from './zonedTime';
import { eventTitle } from './pageTitles';
import { eventDescription, eventPhoto } from './eventFallbacks';
import { eventPath, type EventForUrl } from './eventUrl';
import { agesShort, eventDateParts, suburbOf } from './eventDisplay';
import { offeringLabel } from './eventOffering';
import { formatPrice } from './price';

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
    metaTitle: 'Speed Dating Sydney | Singles Events by Age | FastMatch',
    metaDescription: 'Speed dating in Sydney for singles, grouped by age. Meet face to face at a real venue, not on an app. Established 1999. See dates and book online.',
    keywords: '', // None: Google ignores them.
  },
  events: {
    label: 'Upcoming Events', path: '/events',
    metaTitle: 'Upcoming Speed Dating & Singles Events in Sydney | FastMatch',
    metaDescription: 'See every upcoming FastMatch speed dating and singles event in Sydney, with the date, age group, venue and price. Find your age group and book online.',
    keywords: '', // None: Google ignores them.
  },
  contact: {
    label: 'Contact', path: '/contact',
    metaTitle: 'Contact FastMatch | Sydney Speed Dating Enquiries',
    metaDescription: "Questions about a speed dating event in Sydney, your booking or your matches? Send the FastMatch team a message and we'll get back to you by email.",
    keywords: '',
  },
  privacy: {
    label: 'Privacy Policy', path: '/privacy',
    metaTitle: 'Privacy Policy | FastMatch Australia',
    metaDescription: 'Read how FastMatch collects, uses, and protects your personal information and match details under the Australian Privacy Principles.',
    keywords: '',
  },
  terms: {
    label: 'Terms & Conditions', path: '/terms',
    metaTitle: 'Terms & Conditions | FastMatch Australia',
    metaDescription: "Review FastMatch's terms and conditions for speed dating and singles event bookings, cancellations, refunds, and match privacy.",
    keywords: '',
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
  theme: { name: string }; city: { name: string }; venue: { name: string; address?: string | null };
  ageMin: number; ageMax: number; startsAt: Date | string; cost: unknown; offering?: string | null;
}

/** "Blondes and Redheads speed dating" → "Blondes and Redheads Speed Dating". */
function titleCase(s: string): string {
  return s.trim().split(/\s+/).map((w, i) => (i > 0 && /^(a|an|and|at|for|in|of|on|or|the|to|with)$/i.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
}

/** "Tuesday 23 February 2027", in the event's city. No commas, whichever way this Node writes it: autoSeoUpdates compares it. */
const fullDate = (e: SeoEvent) => new Date(e.startsAt)
  .toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: timeZoneForCity(e.city.name.trim()) })
  .replace(/,/g, '');

/** Google cuts a longer title off. */
const TITLE_FITS = 60;

/**
 * An event's wording when the admin hasn't written any: "Speed Dating
 * Sydney, Ages 45–60, Tue 23 Feb | FastMatch". From its type, ages and date
 * rather than its name, which is usually just the ages typed several ways.
 * No keywords: Google ignores them. A type called "Free …" with a price
 * leaves the price out: it's free with a discount code, so they'd contradict
 * each other.
 */
export function autoEventSeo(e: SeoEvent): { [K in keyof SeoFields]: string } {
  const type = titleCase(e.theme.name);
  const city = e.city.name.trim();
  const { weekday, day, month, time } = eventDateParts(e.startsAt, city);
  const title = `${type} ${city}, Ages ${agesShort(e)}, ${weekday} ${day} ${month}`;
  const named = `${title} | FastMatch`;
  const extras = offeringLabel(e.offering);
  const free = Number(e.cost) === 0;
  const amount = `${free ? 'Free entry' : formatPrice(Number(e.cost))}${extras ? `${!free && extras.startsWith('inc ') ? ' ' : ', '}${extras}` : ''}`;
  const price = !free && /^free\b/i.test(type) ? '' : ` ${amount}.`;
  return {
    metaTitle: named.length <= TITLE_FITS ? named : title,
    metaDescription: `${type} in ${city} for singles aged ${e.ageMin} to ${e.ageMax}. ${fullDate(e)}, ${time.replace(' ', '')}, ${e.venue.name.trim()}, ${suburbOf(e.venue.address, city)}.${price} Book online.`,
    keywords: '',
  };
}

/** The wording autoEventSeo made until the redesign: many events have it saved, and autoSeoUpdates has to know it. */
function earlierEventSeo(e: SeoEvent): { [K in keyof SeoFields]: string } {
  const type = titleCase(e.theme.name);
  const city = e.city.name.trim();
  const ages = `${e.ageMin} to ${e.ageMax}`;
  return {
    metaTitle: `${type} ${ages} Years in ${city} | FastMatch`,
    metaDescription: `Join FastMatch for ${type} in ${city} at ${e.venue.name.trim()} on ${fullDate(e)}. Meet local singles aged ${ages} face to face. Book your spot online today.`,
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
  const now = autoEventSeo(after);
  const updates: Partial<SeoFields> = {};
  // The wording made today, or the one made before the redesign: that one
  // only follows an edit that would have changed it.
  for (const make of [autoEventSeo, earlierEventSeo]) {
    const was = make(before);
    for (const f of SEO_FIELDS) if (after[f] === was[f] && make(after)[f] !== was[f]) updates[f] = now[f] || null;
  }
  return updates;
}

/** A page's or picture's full address on this site ("/events" → "https://fastmatch.com.au/events"). Server only (APP_URL). */
export function siteUrl(path: string): string {
  return /^https?:\/\//i.test(path) ? path : `${(process.env.APP_URL ?? '').replace(/\/+$/, '')}${path}`;
}

/** The company's own address in structured data: an event's organiser and the site point to the homepage's details with it. */
const companyId = () => siteUrl('/#organization');
/** Other ways people write the name. The old site wrote it as two words. */
const OTHER_NAMES = ['Fast Match', 'Fastmatch'];

/**
 * Search engines' "Organization" details, on the homepage. No `sameAs`: it's
 * for our own pages elsewhere (Facebook, Instagram), and we don't have their
 * addresses yet. The Meetup group is gone (January 2027).
 */
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': companyId(),
    name: 'FastMatch',
    alternateName: OTHER_NAMES,
    url: siteUrl('/'),
    logo: siteUrl('/logo.png'),
    description: PAGE_SEO.home.metaDescription,
    slogan: 'Connecting People Face to Face',
    foundingDate: '1999',
    areaServed: { '@type': 'Country', name: 'Australia' },
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', url: siteUrl('/contact'), areaServed: 'AU' },
  };
}

/** "WebSite", on the homepage: where Google takes the name it shows above a result. The address last, for when it uses none of the names. */
export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': siteUrl('/#website'),
    name: 'FastMatch',
    alternateName: [...OTHER_NAMES, new URL(siteUrl('/')).hostname],
    url: siteUrl('/'),
    inLanguage: 'en-AU',
    publisher: { '@id': companyId() },
  };
}

/** The state of each of our cities (prisma/seed.ts). */
const STATES: Record<string, string> = {
  Sydney: 'NSW', Newcastle: 'NSW', 'Central Coast': 'NSW', Wollongong: 'NSW', 'North Coast (NSW)': 'NSW', Canberra: 'ACT',
  Melbourne: 'VIC', Geelong: 'VIC', Brisbane: 'QLD', 'Gold Coast': 'QLD', 'Sunshine Coast': 'QLD', Townsville: 'QLD', Cairns: 'QLD', Rockhampton: 'QLD',
  Adelaide: 'SA', Perth: 'WA', Fremantle: 'WA', Hobart: 'TAS', Darwin: 'NT',
};

/**
 * "162 St Johns Rd, Glebe" in Sydney, part by part as Google asks for it: the
 * street, Glebe, NSW. An address that names no suburb stays whole, with the
 * city as its place.
 */
function postalAddress(address: string | null, cityName: string) {
  const city = cityName.trim();
  const suburb = suburbOf(address, city);
  const postcode = /\b(\d{4})(?:[\s,]+Australia)?\s*$/i.exec(address ?? '')?.[1];
  const parts = (address ?? '').replace(/(?:[\s,]+(?:NSW|VIC|QLD|SA|WA|TAS|ACT|NT|Australia|\d{4}))+\s*$/i, '').split(',').map((p) => p.trim()).filter(Boolean);
  const at = parts.map((p) => p.toLowerCase()).lastIndexOf(suburb.toLowerCase());
  const street = (at > 0 ? parts.slice(0, at) : parts).join(', ');
  return {
    '@type': 'PostalAddress',
    ...(street ? { streetAddress: street } : {}),
    addressLocality: suburb,
    ...(STATES[city] ? { addressRegion: STATES[city] } : {}),
    ...(postcode ? { postalCode: postcode } : {}),
    addressCountry: 'AU',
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
 * Search engines' "Event" details (date, venue, ages, price), on an event's
 * page: Google lists events from them. Only what the page itself shows, so no
 * end time (we don't keep one) and never how many places there are. Tickets
 * are listed only while it can be booked.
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
    location: { '@type': 'Place', name: e.venue.name, address: postalAddress(e.venue.address, e.city.name) },
    typicalAgeRange: `${e.ageMin}-${e.ageMax}`,
    isAccessibleForFree: Number(e.cost) === 0,
    ...(state.availability === 'open'
      ? { offers: { '@type': 'Offer', url, price: Number(e.cost).toFixed(2), priceCurrency: 'AUD', availability: `https://schema.org/${state.soldOut ? 'SoldOut' : 'InStock'}` } }
      : {}),
    organizer: { '@type': 'Organization', '@id': companyId(), name: 'FastMatch', url: siteUrl('/') },
  };
}

/** JSON for a script tag: "<" written so text typed by an admin can never close the tag. */
export const jsonLdText = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');
