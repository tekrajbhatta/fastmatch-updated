import { suburbOf } from './eventDisplay';
import { adWhen, eventAdWords, type AdDesign, type AdEvent } from './socialAd';

/**
 * Gil's ads and blasts for the relaunch, put right (the user, 30 Dec 2026),
 * for src/scripts/relaunchWords.ts:
 *   - the five ads src/scripts/fixAds.ts deleted come back, with the date,
 *     ages, venue and price of their events as they are now;
 *   - the ad about the three free events spells FastMatch right, and its
 *     dates can be read in every size;
 *   - the three "We're back!!" blasts lose "Australia's original speed dating
 *     pioneers", their link to google.com and the ended code FMDCFREE.
 */

// ---- ads ----

/** The ad about the three free events, still there. */
export const FREE_EVENTS_AD = 'cmy2m83b30009bafyv34py3ve';

/**
 * The deleted ads, each with the number of the event it's about now. Two were
 * linked to an event that has moved: the ad for 9 February is about #50.
 */
export const ADS_BACK: { id: string; was: string; event: number }[] = [
  { id: 'cmy2lma750001bafyn0spq7cn', was: 'Valentines Day Speed Dating Glebe, 45 to 60 years', event: 50 },
  { id: 'cmy2m4goz0005bafyp1led94y', was: 'Valentines Day Speed Dating Surry Hills, 25 to 45 years', event: 47 },
  { id: 'cmy2m20mv0003bafyvpun5e4q', was: 'Valentines Day Speed Dating Surry Hills, 30 to 45 years', event: 46 },
  { id: 'cmy2m5rse0007bafymyvsuhl7', was: 'Valentines Day Speed Dating Glebe, 40 to 55 years', event: 51 },
  { id: 'cmy2mc1d2000bbafy175mmegd', was: 'Speed Dating Glebe, 30 to 55 years', event: 42 },
];

const RICH = '<!--rich-->';
const YELLOW = 'color:rgb(255, 212, 59)';
const escape = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type RelaunchEvent = AdEvent & { cost: unknown; venue: { name: string; address: string | null } };

/** One of the five, in Gil's own words, photo and colours, with its event's details. "Free" only when the event costs $0. */
export function relaunchAd(e: RelaunchEvent): { name: string; free: boolean; design: AdDesign } {
  const free = Number(e.cost) === 0;
  const suburb = suburbOf(e.venue.address, e.city.name);
  // The type without "Free", which the second line says when it's so.
  const type = e.theme.name.replace(/^free\s+/i, '').trim();
  const title = type.toLowerCase() === 'speed dating' ? 'Speed Dating' : type;
  const people = Math.max(e.maxMen, e.maxWomen);
  const lines = {
    first: title === 'Speed Dating' ? 'FastMatch Speed Dating' : title,
    second: free ? 'FREE RELAUNCH EVENT' : 'RELAUNCH EVENT',
    ages: `Ages ${e.ageMin}–${e.ageMax} years - ${e.venue.name}, ${suburb}`,
    sub: `We're back!... and rolling out speed dating events again the FastMatch way!${free ? '...and to celebrate our return we are giving away FREE places to this event.' : ''} Chat, banter, laugh and flirt with up to ${people} singles for 5 minutes each and then choose your matches.`,
    offer: free ? 'Reserve your FREE place now' : 'Reserve your place now',
  };
  return {
    name: `${title} ${suburb}, ${e.ageMin} to ${e.ageMax} years`,
    free,
    design: {
      badge: 'Established 1999',
      head: `${RICH}<div><span style="font-size:11.2px">${escape(lines.first)} </span><span style="text-decoration:underline;${YELLOW};font-size:11.2px">${lines.second}</span></div>`,
      venue: `${RICH}<div>${escape(lines.ages)}</div><div>${escape(adWhen(e.startsAt, e.city.name))}</div>`,
      sub: `${RICH}<div>${escape(lines.sub)}</div>`,
      offerLabel: '',
      offerText: `${RICH}<div><span style="${YELLOW}">${lines.offer}</span></div>`,
      code: '',
      book: 'Book now at fastmatch.com.au',
      tpl: 'brand',
      img: 1,
      photo: '5d6f1efc35a85903ed2c65ef46439ffa.jpg',
      focus: 58,
      boxes: { badge: null, code: null, book: null },
      auto: eventAdWords(e),
    },
  };
}

/**
 * The free events' ad: the name as it's written everywhere now, and no blank
 * lines between its words (with them, the three dates were too small to read
 * in the Facebook and Instagram size). Null when there's nothing to change.
 */
export function freeEventsAdRight(design: AdDesign): AdDesign | null {
  const sub = design.sub.replace(/\bFastmatch way\b/g, 'FastMatch way').replace(/<div>(?:<br\s*\/?>|\s*)<\/div>/g, '');
  return sub === design.sub ? null : { ...design, sub };
}

/** An ad's line as plain words, for the preview. */
export const adText = (value: string) => value.replace(/<\/div><div>/g, ' / ').replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// ---- blasts ----

export const BLASTS: { id: string; title: string }[] = [
  { id: 'cmwrtd2k5000lfra6kbxf9l1h', title: "We're back!!… FREE RELAUNCH EVENTS" },
  { id: 'cmxb3swm60005qsvndm4fth3q', title: "We're back!!… sign up now for special re-launch offers!" },
  { id: 'cmweabl1v000aw40rnuc0eofe', title: "We're back!!" },
];

/** What a blast mustn't say any more. */
const NOT_ANY_MORE = /original speed dating|pioneers|google\.com|FMDCFREE/i;

type BlastWords = { heading: string | null; freeText: string | null };

/**
 * A blast's words put right, and what changed. Null when nothing needs it.
 * `left`: something it mustn't say is still there, in words this doesn't know.
 */
export function blastPutRight(b: BlastWords): { words: BlastWords; changes: string[]; left: boolean } | null {
  if (!NOT_ANY_MORE.test(`${b.heading} ${b.freeText}`)) return null;
  const changes: string[] = [];
  const change = (text: string | null, what: string, from: RegExp, to: string) => {
    if (!text || !from.test(text)) return text;
    changes.push(what);
    return text.replace(from, to);
  };
  let heading = change(b.heading, 'the link to google.com is gone, its words stay', /<a href="https:\/\/www\.google\.com\/?" style="([^"]*)">([^<]*)<\/a>/, '<span style="$1">$2</span>');
  heading = change(heading, '"POPULARt" -> "POPULAR"', /\bPOPULARt\b/, 'POPULAR');
  // (One of them breaks this sentence into lines.)
  heading = change(heading, `"AUSTRALIA'S ORIGINAL SPEED DATING PIONEERS, ARE BACK" -> "FASTMATCH IS BACK"`, /AUSTRALIA'S ORIGINAL SPEED DATING\s*(?:<br\s*\/?>)?\s*PIONEERS, ARE BACK/, 'FASTMATCH IS BACK');
  const freeText = change(b.freeText, '"(Use code FMDCFREE)" is gone', /\s*\(Use code FMDCFREE\)/, '');
  return { words: { heading, freeText }, changes, left: NOT_ANY_MORE.test(`${heading} ${freeText}`) };
}
