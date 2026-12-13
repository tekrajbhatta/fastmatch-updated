import { venueLineWithCity } from '@/lib/venue';
import EventCard from '@/components/site/EventCard';
import { eventDescription, eventPhoto } from '@/lib/eventFallbacks';
import { formatEventForViewer } from '@/lib/timezone';

export interface EventListItem {
  id: string;
  /** Its page (src/lib/eventUrl.ts). */
  path: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  venue: { name: string; address: string | null; imageUrl: string | null; description: string | null };
  startsAt: string;
  ageMin: number;
  ageMax: number;
  // No booked counts here on purpose: members must not see how full an event
  // is (a half-empty night shouldn't talk anyone out of coming), and
  // /api/events no longer sends them at all.
  bookedByMe: boolean;
  theme: { name: string };
  city: { name: string };
}

/** The Upcoming Events cards, as a logged-out visitor sees them. Drawn by the page in the browser, and on the server for its first view. */
export default function EventGrid({ events }: { events: EventListItem[] }) {
  return (
    // Three across on a desktop, two on a tablet, one on a phone — each card
    // at least 340px. A little closer to the screen edge than the page text
    // on phones (16px), as the cards carry their own border.
    <div className="mx-auto grid w-full max-w-[1264px] grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-[clamp(18px,2vw,28px)] px-[clamp(16px,2.2vw,32px)]">
      {events.map((event) => {
        const when = formatEventForViewer(event.startsAt, event.city.name);
        // The event's own photo and description, or its venue's when it has none.
        const photo = eventPhoto(event);

        return (
          <EventCard
            key={event.id}
            href={event.path}
            tag={event.theme.name}
            title={event.name}
            venue={venueLineWithCity(event.venue, event.city.name)}
            photo={photo ? { src: photo, alt: `${event.theme.name}, ${event.name}` } : null}
            description={eventDescription(event)}
            date={`${when.shortDate}, ${when.time}`}
            zone={when.note ? `(${when.note})` : undefined}
            ages={`Ages ${event.ageMin}–${event.ageMax}`}
            badge={
              event.bookedByMe ? (
                <span className="whitespace-nowrap rounded-[999px_999px_999px_4px] bg-match-400 px-3 py-[5px] text-[13px] font-extrabold leading-[1.3] text-plum-900">
                  Booked
                </span>
              ) : undefined
            }
          />
        );
      })}
    </div>
  );
}
