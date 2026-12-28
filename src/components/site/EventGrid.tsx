import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { linkClass } from '@/components/site/button';
import EventCard, { type EventCardProps } from '@/components/site/EventCard';
import { eventDescription, eventPhoto } from '@/lib/eventFallbacks';
import { agesText, eventDateParts, ownName, suburbOf } from '@/lib/eventDisplay';
import type { FilterableEvent } from '@/lib/eventFilters';
import { formatPrice } from '@/lib/price';
import { timeZoneForCity } from '@/lib/timezone';
import { namesCity } from '@/lib/venue';
import { dateIn } from '@/lib/zonedTime';

/** An event as GET /api/events and upcomingEvents() give it. */
export interface EventListItem {
  id: string;
  /** Its page (src/lib/eventUrl.ts). */
  path: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  venue: { name: string; address: string | null; imageUrl: string | null; description: string | null };
  startsAt: string | Date;
  ageMin: number;
  ageMax: number;
  cost: unknown;
  offering: string | null;
  // No booked counts here on purpose: members must not see how full an event
  // is (a half-empty night shouldn't talk anyone out of coming), only whether
  // every place is taken, and /api/events doesn't send them at all.
  soldOut: boolean;
  fullForYou: boolean;
  bookedByMe: boolean;
  theme: { name: string };
  city: { name: string };
}

/** What an event's card shows, as plain text. */
export function eventCard(e: EventListItem): EventCardProps {
  const { weekday, day, month, time } = eventDateParts(e.startsAt, e.city.name);
  // The event's own photo and description, or its venue's when it has none.
  const photo = eventPhoto(e);
  const address = e.venue.address?.trim();
  const place = address || e.venue.name;
  const withCity = namesCity(place, e.city.name) ? address ?? null : [address, e.city.name].filter(Boolean).join(', ');
  return {
    href: e.path,
    type: e.theme.name,
    name: ownName(e),
    ages: agesText(e),
    date: `${weekday} ${day} ${month}`,
    time,
    startsAt: new Date(e.startsAt).toISOString(),
    city: e.city.name,
    venue: e.venue.name,
    address: withCity || null,
    suburb: suburbOf(address, e.city.name),
    photo: photo ? { src: photo, alt: `${e.theme.name}, ${e.name}` } : null,
    description: eventDescription(e),
    price: formatPrice(Number(e.cost)),
    offering: e.offering,
    status: e.bookedByMe ? 'booked' : e.soldOut || e.fullForYou ? 'sold-out' : null,
  };
}

/** An event in a list that can be filtered: its card, and what the filters look at. */
export interface ListedEvent extends FilterableEvent { id: string; card: EventCardProps }

export function listedEvent(e: EventListItem): ListedEvent {
  const card = eventCard(e);
  const timeZone = timeZoneForCity(e.city.name);
  const day = new Date(e.startsAt).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone });
  return {
    id: e.id,
    city: e.city.name,
    type: e.theme.name,
    month: dateIn(e.startsAt, timeZone).slice(0, 7),
    ageMin: e.ageMin,
    ageMax: e.ageMax,
    words: [card.type, e.name, card.ages, day, card.venue, card.address, card.suburb, card.city, card.price, card.offering, card.description].filter(Boolean).join(' '),
    card,
  };
}

/** Event cards side by side: three on a desktop, two on a tablet, one on a phone. The same width however many there are. */
export const EVENT_CARDS = 'grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-6';

/** The cards on Upcoming Events, as a visitor sees them. */
export default function EventGrid({ events }: { events: ListedEvent[] }) {
  return (
    <div className={EVENT_CARDS}>
      {events.map((e, i) => <EventCard key={e.id} event={e.card} eager={i < 3} />)}
    </div>
  );
}

/** "See all events →", beside a few of them. */
export function AllEventsLink({ className }: { className: string }) {
  return (
    <Link href="/events" className={`${linkClass} inline-flex min-h-[44px] items-center gap-2 leading-[1.3] ${className}`}>
      See all events<Icon name="arrow-right" size={18} strokeWidth={2.2} />
    </Link>
  );
}
