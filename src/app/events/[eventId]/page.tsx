import type { Metadata } from 'next';
import { calculateAge } from '@/lib/age';
import { getCurrentMember } from '@/lib/auth';
import { getCurrentStaff, canSeeCity } from '@/lib/staff';
import { eventAvailability } from '@/lib/eventAvailability';
import { dayOrdinal, eventsNearAge } from '@/lib/eventDisplay';
import { eventPhoto } from '@/lib/eventFallbacks';
import { placesTaken } from '@/lib/capacity';
import { eventTitle, pageTitle } from '@/lib/pageTitles';
import { currentEventAddress, findEvent } from '@/lib/eventAddress';
import { eventPath } from '@/lib/eventUrl';
import { toPublicEvent } from '@/lib/publicEvent';
import { autoEventSeo, eventJsonLd, withFallback } from '@/lib/seo';
import { seoMetadata } from '@/lib/seoMetadata';
import { upcomingEvents } from '@/lib/upcomingEvents';
import MoveOn from '@/components/MoveOn';
import EventPreview from '@/components/site/EventPreview';
import JsonLd from '@/components/site/JsonLd';
import MoreEvents from '@/components/site/MoreEvents';
import EventPage from './EventPage';

type Props = { params: Promise<{ eventId: string }> };

// Not for search engines: no such event, a draft, or one hidden from the public.
const HIDDEN = { index: false } as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await findEvent((await params).eventId);
  if (!event) return { title: pageTitle('Event'), robots: HIDDEN };
  // As on the page itself: a copy that's still a draft is staff's alone (Gil,
  // or the location's franchisee).
  if (event.draft) {
    const staff = await getCurrentStaff();
    if (!staff || !canSeeCity(staff, event.cityId)) return { title: pageTitle('Event'), robots: HIDDEN };
  }
  if (event.draft || event.visibility !== 'PUBLIC') return { title: pageTitle(eventTitle(event)), robots: HIDDEN };
  // The "SEO" boxes on the event form, or wording made from its details.
  return seoMetadata(withFallback(event, autoEventSeo(event)), eventPath(event), eventPhoto(event));
}

export default async function Page({ params }: Props) {
  const { eventId } = await params;
  const event = await findEvent(eventId);
  if (!event || event.draft || event.visibility !== 'PUBLIC') return <EventPage eventId={event?.id ?? eventId} path={`/events/${eventId}`} />;
  const moved = await currentEventAddress();
  if (moved) return <MoveOn to={moved} />;

  const member = await getCurrentMember();
  const [taken, upcoming] = await Promise.all([
    placesTaken(event.id),
    // Only for "More events near your age": without them the rest still shows.
    upcomingEvents(member).catch((err) => {
      console.error("Couldn't read the upcoming events for an event's page", err);
      return [];
    }),
  ]);
  const availability = eventAvailability(event);
  const soldOut = taken.men + taken.women >= event.maxMen + event.maxWomen;
  const evenPlaces = event.maxMen === event.maxWomen;
  const age = member ? calculateAge(member.dateOfBirth) : null;
  // "Can't make the 9th?" only to someone who could have booked it.
  const listed = upcoming.find((e) => e.id === event.id);
  const bookable = !!listed && !listed.bookedByMe && !listed.soldOut && !listed.fullForYou && (age === null || (age >= event.ageMin && age <= event.ageMax));
  const others = eventsNearAge(upcoming, event, age);
  const more = others.length > 0 && <MoreEvents events={others} cantMake={bookable ? dayOrdinal(event.startsAt, event.city.name) : null} />;
  return (
    <>
      {availability !== 'not-open' && <JsonLd data={eventJsonLd(event, { availability, soldOut })} />}
      {/* A member's page depends on them (booked, age, friends), and one that
          can't be booked says why, so those load as before. */}
      <EventPage
        eventId={event.id}
        path={eventPath(event)}
        evenPlaces={evenPlaces}
        more={more}
        preview={member || availability !== 'open' ? undefined : (
          <EventPreview
            event={{ ...toPublicEvent(event, taken), cost: event.cost.toString() }}
            soldOut={soldOut}
            evenPlaces={evenPlaces}
          />
        )}
      />
    </>
  );
}
