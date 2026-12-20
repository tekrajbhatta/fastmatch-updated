import { z } from 'zod';
import { timeZoneForCity } from './timezone';
import { eventLabel } from './eventLabel';
import { isSafeUploadName } from './uploadName';

/**
 * Social Ads (Gil, 20 Dec 2026): ads made in his Ad Maker
 * (src/app/admin/ad-maker/ad-maker.html), saved, opened again, and copied for
 * other events.
 *
 * An ad is its words, formatting, photo and colours (its design), and `auto`:
 * what its event filled in when it was made. That's how a copy for another
 * event knows which words were the event's and which Gil wrote.
 */

/** The ad's lines, each plain text or the editor's HTML after "<!--rich-->". */
export const AD_LINES = ['badge', 'head', 'venue', 'sub', 'offerLabel', 'offerText', 'code', 'book'] as const;

const line = z.string().max(10_000, 'That’s too much text for an ad.');
const autoLine = z.string().max(1000);
const colour = z.string().regex(/^#[0-9a-f]{6}$/i);

export const adDesignSchema = z.object({
  badge: line, head: line, venue: line, sub: line, offerLabel: line, offerText: line, code: line, book: line,
  tpl: z.enum(['brand', 'classic']),
  /** One of the Ad Maker's own photos, unless `photo` names an uploaded one (/api/uploads/<name>). */
  img: z.number().int().min(0).max(3),
  photo: z.string().refine(isSafeUploadName).nullable(),
  focus: z.number().min(0).max(100),
  /** The badge, code and booking button's own colours; null: the template's. */
  boxes: z.object({ badge: colour.nullable(), code: colour.nullable(), book: colour.nullable() }),
  auto: z.object({ head: autoLine, venue: autoLine, sub: autoLine }),
});
export type AdDesign = z.infer<typeof adDesignSchema>;
export type AdWords = AdDesign['auto'];

const name = z.string().trim().max(120, 'Please keep the name under 120 characters.');
const picture = z.string().max(600_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/);
export const newAdSchema = z.object({ name, eventId: z.string().max(40).nullable(), design: adDesignSchema, picture: picture.optional() });
export const adEditSchema = z.object({ name, design: adDesignSchema, picture }).partial();
export const adCopySchema = z.object({ eventId: z.string().max(40).nullable() });

export type AdEvent = {
  name: string;
  startsAt: string | Date;
  ageMin: number;
  ageMax: number;
  maxMen: number;
  maxWomen: number;
  ratingAudience: string;
  theme: { name: string };
  venue: { name: string };
  city: { name: string };
};

/** "Wed 18 Nov, 7:30pm", on the event city's clock: as the Ad Maker's own example. */
export function adWhen(startsAt: string | Date, cityName: string): string {
  const at = new Date(startsAt);
  const timeZone = timeZoneForCity(cityName);
  const date = at.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone }).replace(',', '');
  const time = at.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone }).replace(/\s?(am|pm)/i, (m) => m.trim().toLowerCase());
  return `${date}, ${time}`;
}

/** The words an event puts in its ad: its type, its ages, venue and date, and how many people to meet. */
export function eventAdWords(e: AdEvent): AdWords {
  // Speed dating: the most dates anyone has (one with each person on the
  // other side). Anything else (a day at the races, say) has no such line.
  const dates = e.ratingAudience === 'OPPOSITE_GENDER' ? Math.max(e.maxMen, e.maxWomen) : 0;
  return {
    head: e.theme.name,
    // Ages, venue, then the date and time on a second line.
    venue: `Ages ${e.ageMin}–${e.ageMax} · ${e.venue.name}\n${adWhen(e.startsAt, e.city.name)}`,
    sub: dates > 0 ? `Meet up to ${dates} singles, 5 minutes each.` : '',
  };
}

/** The Ad Maker's "Event night" example: what stands in for an event's words in an ad that has none. */
export const EXAMPLE_WORDS: AdWords = {
  head: 'Professional Speed Dating',
  venue: 'Ages 35–49 · Soultrap Bar\nWed 18 Nov, 7:30pm',
  sub: 'Meet up to 12 singles, 5 minutes each.',
};

/** A new ad for an event: its words, and the rest of the Ad Maker's "Event night" starting point. */
export function newEventDesign(e: AdEvent): AdDesign {
  const auto = eventAdWords(e);
  return {
    ...auto, auto,
    badge: "Australia's original speed dating pioneers", offerLabel: 'Limited spots available', offerText: 'Reserve your place now', code: '', book: 'Book now at fastmatch.com.au',
    tpl: 'brand', img: 2, photo: null, focus: 50, boxes: { badge: null, code: null, book: null },
  };
}

/** The name a new ad starts with: "Valentines Day Speed Dating, 45 to 60 years". */
export const eventAdName = (e: { name: string; theme: { name: string } }) => eventLabel(e).slice(0, 120);

// ---- changing which event an ad is for ----

const RICH = '<!--rich-->';
const unescape = (t: string) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const escape = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A line's value as the Ad Maker writes it (linesHtml there): a div a line, a span for each styled run. */
function readLines(value: string): { style: string; text: string }[][] {
  if (!value.startsWith(RICH)) return value.split('\n').map((t) => [{ style: '', text: t }]);
  return [...value.slice(RICH.length).matchAll(/<div>([\s\S]*?)<\/div>/g)].map(([, html]) =>
    [...html.matchAll(/<span style="([^"]*)">([^<]*)<\/span>|([^<]+)/g)].map((m) => ({ style: m[1] ?? '', text: unescape(m[2] ?? m[3] ?? '') })));
}
const plain = (value: string) => readLines(value).map((l) => l.map((r) => r.text).join('')).join(' ').replace(/\s+/g, ' ').trim().toLowerCase();

/** New words in an old line's formatting: each line takes the look most of the old one had. */
function reword(old: string, words: string): string {
  if (!old.startsWith(RICH) || !words) return words;
  const looks = readLines(old).filter((l) => l.some((r) => r.text.trim())).map((l) => {
    const by = new Map<string, number>();
    for (const r of l) by.set(r.style, (by.get(r.style) ?? 0) + r.text.trim().length);
    return [...by].sort((a, b) => b[1] - a[1])[0][0];
  });
  if (looks.every((s) => !s)) return words;
  return RICH + words.split('\n').map((t, i) => {
    const style = looks[Math.min(i, looks.length - 1)];
    return `<div>${style ? `<span style="${style}">${escape(t)}</span>` : escape(t)}</div>`;
  }).join('');
}

/**
 * The design with another event's words (or the same event's, after its
 * details changed). The ages, venue and date always change, so an ad never
 * goes out with the wrong date. The headline and "Meet up to…" change only
 * while they're still the last event's words: Gil's own stay. Everything
 * else (photo, badge, offer, code, sizes, colours) stays as it is.
 *
 * `event` null: for no event in particular, so no ages, venue or date.
 */
export function designForEvent(d: AdDesign, event: AdEvent | null): AdDesign {
  if (!event) return { ...d, venue: '', auto: EXAMPLE_WORDS };
  const now = eventAdWords(event);
  const own = (k: 'head' | 'sub') => plain(d[k]) !== plain(d.auto[k]);
  return {
    ...d,
    venue: reword(d.venue, now.venue),
    head: own('head') ? d.head : reword(d.head, now.head),
    sub: own('sub') ? d.sub : reword(d.sub, now.sub),
    auto: now,
  };
}

/** A saved ad whose event has changed since: the design brought up to date, or null when there's nothing to change. */
export function updatedDesign(d: AdDesign, event: AdEvent | null): AdDesign | null {
  if (!event) return null;
  const now = eventAdWords(event);
  if (now.head === d.auto.head && now.venue === d.auto.venue && now.sub === d.auto.sub) return null;
  const next = designForEvent(d, event);
  return (['head', 'venue', 'sub'] as const).some((k) => next[k] !== d[k]) ? next : null;
}
