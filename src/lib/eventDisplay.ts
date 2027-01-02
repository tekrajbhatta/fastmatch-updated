import { timeZoneForCity } from './timezone';

/**
 * How the redesigned pages write an event (Dec 2026): "Tue 9 Feb · 7 pm",
 * "Ages 45 to 60", its suburb, the homepage's age groups and the dates in
 * its top bar. All from the event's own data. Times are on the event city's
 * clock (timezone.ts).
 *
 * No Prisma import: pages use it in the browser too.
 */

interface Ages { ageMin: number; ageMax: number }

/** "Tue", "9", "Feb" and "7 pm" (or "7:30 pm"), on the event city's own clock. */
export function eventDateParts(startsAt: string | Date, cityName: string) {
  const at = new Date(startsAt);
  const timeZone = timeZoneForCity(cityName);
  const date = (options: Intl.DateTimeFormatOptions) => at.toLocaleDateString('en-AU', { ...options, timeZone });
  return {
    weekday: date({ weekday: 'short' }),
    day: date({ day: 'numeric' }),
    month: date({ month: 'short' }),
    time: at.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone }).replace(':00', '').replace(/\s/g, ' '),
  };
}

/** "9th", "21st": the day of the month, on the event city's clock. */
export function dayOrdinal(startsAt: string | Date, cityName: string): string {
  const day = Number(eventDateParts(startsAt, cityName).day);
  const ending = day % 100 >= 11 && day % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][day % 10] ?? 'th';
  return `${day}${ending}`;
}

/** "Ages 45 to 60" */
export const agesText = (e: Ages) => `Ages ${e.ageMin} to ${e.ageMax}`;
/** "45–60", where there's little room. */
export const agesShort = (e: Ages) => `${e.ageMin}–${e.ageMax}`;

/**
 * A venue's suburb: what follows the last comma of its address ("162 St
 * Johns Road, Glebe"), without the state, postcode or city. The city when
 * the address has no such comma.
 */
export function suburbOf(address: string | null | undefined, cityName: string): string {
  const city = cityName.trim();
  const parts = (address ?? '')
    .split(',')
    .map((p) => p.replace(/\b(NSW|VIC|QLD|SA|WA|TAS|ACT|NT|Australia)\b/gi, ' ').replace(/\b\d{4}\s*$/, ' ').replace(/\s+/g, ' ').trim())
    .filter((p) => p && p.toLowerCase() !== city.toLowerCase());
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  return last && !/\d/.test(last) ? last : city;
}

const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter(Boolean);
const AGE_WORDS = ['all', 'age', 'ages', 'aged', 'year', 'years', 'yr', 'yrs', 'old', 'olds', 'to', 'and', 'from', 'for', 'between', 'over', 'under', 'in', 'at', 'the', 'syd', 'nsw', 's'];

/**
 * An event's own name, when it says something its card doesn't show already
 * ("All age mingle"). Most are only the ages typed out ("45 to 60 years"),
 * sometimes with the place: null for those.
 */
export function ownName(e: { name: string; theme: { name: string }; city: { name: string }; venue: { name: string; address?: string | null } }): string | null {
  const shown = new Set([...AGE_WORDS, ...words(`${e.theme.name} ${e.city.name} ${e.venue.name} ${e.venue.address ?? ''}`)]);
  return words(e.name).some((w) => !shown.has(w)) ? e.name.trim() : null;
}

/**
 * The first sentence of an event's description, for its card. All of it when
 * it has no end. An abbreviation followed by a capital ("St. Kilda") counts
 * as an end.
 */
export function firstSentence(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.match(/^.*?[.!?]["”'’)]?(?=\s+["“'‘(]?[A-Z0-9]|$)/)?.[0] ?? t;
}

/** The homepage's age group buttons. Only those with an event in them show. */
export const AGE_GROUPS = [[18, 30], [25, 45], [30, 50], [45, 60], [50, 65], [60, 75]] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

/** Whether an event is in a group: at least half of its ages are, or it takes everyone in the group. */
export function inAgeGroup(e: Ages, [from, to]: AgeGroup): boolean {
  const shared = Math.min(e.ageMax, to) - Math.max(e.ageMin, from);
  return (e.ageMin <= from && e.ageMax >= to) || (shared >= 0 && shared >= (e.ageMax - e.ageMin) / 2);
}

/** "9, 10 & 16 February", or "24 February, 3 & 10 March" ("24 Feb, 3 & 10 Mar" when short). Give the starts in order. */
export function datesInWords(starts: (string | Date)[], cityName: string, month: 'long' | 'short' = 'long'): string {
  const timeZone = timeZoneForCity(cityName);
  const months: { name: string; days: string[] }[] = [];
  for (const s of starts) {
    const at = new Date(s);
    const name = at.toLocaleDateString('en-AU', { month, timeZone });
    const day = at.toLocaleDateString('en-AU', { day: 'numeric', timeZone });
    const last = months[months.length - 1];
    if (last?.name !== name) months.push({ name, days: [day] });
    else if (!last.days.includes(day)) last.days.push(day);
  }
  return months.map(({ name, days }) => `${days.length > 1 ? `${days.slice(0, -1).join(', ')} & ` : ''}${days[days.length - 1]} ${name}`).join(', ');
}

/**
 * What the homepage's top bar announces: the next special type of event
 * (any but plain "Speed dating") and its next dates, four at most. Null when
 * none is coming up. Give the events in date order. `short` is the same on one
 * line of a phone: "Free speed dating" becomes "Free events: 27 Jan, 2 & 3 Feb".
 */
export function nextThemedDates(events: { startsAt: string | Date; theme: { name: string }; city: { name: string } }[]): { title: string; dates: string; short: string } | null {
  const first = events.find((e) => e.theme.name.trim().toLowerCase() !== 'speed dating');
  if (!first) return null;
  const same = events.filter((e) => e.theme.name === first.theme.name && e.city.name === first.city.name).slice(0, 4);
  const type = first.theme.name.trim();
  const starts = same.map((e) => e.startsAt);
  return {
    title: `${type} in ${first.city.name}`,
    dates: datesInWords(starts, first.city.name),
    short: `${type.replace(/\bspeed dating$/i, 'events')}: ${datesInWords(starts, first.city.name, 'short')}`,
  };
}

/**
 * The event in the homepage's banner, and in the bar at its bottom: the first
 * paid one this visitor can still book (the user, 1 January 2027). A free one
 * only when no paid one is left.
 */
export function bannerEvent<E extends { cost: unknown; bookedByMe: boolean; soldOut: boolean; fullForYou: boolean }>(events: E[]): E | undefined {
  const open = events.filter((e) => !e.bookedByMe && !e.soldOut && !e.fullForYou);
  return open.find((e) => Number(e.cost) > 0) ?? open[0];
}

/**
 * "More events near your age", on an event's page: three others that can be
 * booked, the most alike in ages first. For a visitor, those that share some
 * ages with this one; for a member, those they're the right age for.
 */
export function eventsNearAge<T extends Ages & { id: string; startsAt: string | Date; soldOut: boolean; fullForYou: boolean; bookedByMe: boolean }>(
  events: T[], event: Ages & { id: string }, memberAge: number | null,
): T[] {
  const apart = (e: Ages) => Math.abs(e.ageMin - event.ageMin) + Math.abs(e.ageMax - event.ageMax);
  return events
    .filter((e) => e.id !== event.id && !e.soldOut && !e.fullForYou && !e.bookedByMe)
    .filter((e) => (memberAge === null ? Math.min(e.ageMax, event.ageMax) > Math.max(e.ageMin, event.ageMin) : e.ageMin <= memberAge && memberAge <= e.ageMax))
    .sort((a, b) => apart(a) - apart(b) || new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 3);
}
