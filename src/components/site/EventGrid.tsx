import EventCard, { type EventCardProps } from '@/components/site/EventCard';
import { eventDescription, eventPhoto } from '@/lib/eventFallbacks';
import { agesText, eventDateParts, ownName, suburbOf } from '@/lib/eventDisplay';
import { formatPrice } from '@/lib/price';
import { namesCity } from '@/lib/venue';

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

/** Event cards side by side: three on a desktop, two on a tablet, one on a phone. The same width however many there are. */
export const EVENT_CARDS = 'grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-6';

/** The Upcoming Events cards, as a logged-out visitor sees them. Drawn by the page in the browser, and on the server for its first view. */
export default function EventGrid({ events }: { events: EventListItem[] }) {
  return (
    <div className={EVENT_CARDS}>
      {events.map((e) => <EventCard key={e.id} event={eventCard(e)} />)}
    </div>
  );
}
