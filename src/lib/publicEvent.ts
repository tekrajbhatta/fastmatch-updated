import type { City, Event, EventTheme, Gender, Venue } from '@prisma/client';
import { eventAvailability } from './eventAvailability';
import { noMatches } from './ratingAudience';
import { offeringLabel } from './eventOffering';
import { eventPath } from './eventUrl';

type EventWithRefs = Event & { theme: EventTheme; city: City; venue: Venue };

/**
 * What the public site may know about an event: what the pages show, and
 * whether it's sold out. Built field by field rather than by removing a few,
 * so a column added to Event or Venue later stays private unless it's added
 * here on purpose.
 *
 * Never included: expenses, the "Event confirmed" tick, the maximums or how
 * many men and women have booked (members mustn't see how full a night is,
 * and competitors mustn't see what it cost), the venue's phone and website,
 * and the admin's own flags (draft, visibility, status, series, matching).
 *
 * `viewerGender` is the signed-in member's, if any: they're also told when
 * every place for their gender is taken, since they couldn't book it either.
 * A visitor who isn't signed in only learns whether the whole night is full.
 *
 * `booked` is places taken (src/lib/capacity.ts): paid bookings plus those
 * held by payment pages still open.
 */
export function toPublicEvent(e: EventWithRefs, booked: { men: number; women: number }, viewerGender?: Gender | null) {
  return {
    id: e.id,
    // Where its page is (src/lib/eventUrl.ts).
    path: eventPath(e),
    name: e.name,
    description: e.description,
    photoUrl: e.photoUrl,
    startsAt: e.startsAt,
    ageMin: e.ageMin,
    ageMax: e.ageMax,
    cost: e.cost,
    // What the price includes ("inc one drink"), or null: shown beside it.
    offering: offeringLabel(e.offering),
    fastmatchDiscounts: e.fastmatchDiscounts,
    groupDiscounts: e.groupDiscounts,
    themeId: e.themeId,
    cityId: e.cityId,
    theme: { id: e.theme.id, name: e.theme.name },
    city: { id: e.city.id, name: e.city.name },
    // imageUrl and description: the venue's own picture and text, shown for
    // an event that has no photo or description of its own (see
    // src/lib/eventFallbacks.ts).
    venue: {
      id: e.venue.id, name: e.venue.name, address: e.venue.address, logoUrl: e.venue.logoUrl,
      imageUrl: e.venue.imageUrl, description: e.venue.description,
    },
    // Whether it can be booked, and if not why: the event page shows
    // "finished", "cancelled" or "not open" instead of the booking panel.
    availability: eventAvailability(e),
    // No check-in or matches (a day at the races, say): no Check in button.
    noMatches: noMatches(e),
    // Every place, men's and women's together, taken.
    soldOut: booked.men + booked.women >= e.maxMen + e.maxWomen,
    // Every place for the signed-in member's gender taken (false when signed out).
    fullForYou: viewerGender === 'MALE' ? booked.men >= e.maxMen : viewerGender === 'FEMALE' ? booked.women >= e.maxWomen : false,
  };
}

export type PublicEvent = ReturnType<typeof toPublicEvent>;
