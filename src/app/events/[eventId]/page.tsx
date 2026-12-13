import { cache } from 'react';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { getCurrentMember } from '@/lib/auth';
import { getCurrentStaff, canSeeCity } from '@/lib/staff';
import { eventAvailability } from '@/lib/eventAvailability';
import { eventPhoto } from '@/lib/eventFallbacks';
import { placesTaken } from '@/lib/capacity';
import { eventTitle, pageTitle } from '@/lib/pageTitles';
import { autoEventSeo, eventJsonLd, withFallback } from '@/lib/seo';
import { seoMetadata } from '@/lib/seoMetadata';
import EventPreview from '@/components/site/EventPreview';
import JsonLd from '@/components/site/JsonLd';
import EventPage from './EventPage';

type Props = { params: Promise<{ eventId: string }> };

// Read once for the metadata and the page.
const findEvent = cache((id: string) => prisma.event.findUnique({ where: { id }, include: { theme: true, city: true, venue: true } }));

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
  return seoMetadata(withFallback(event, autoEventSeo(event)), `/events/${event.id}`, eventPhoto(event));
}

export default async function Page({ params }: Props) {
  const event = await findEvent((await params).eventId);
  if (!event || event.draft || event.visibility !== 'PUBLIC') return <EventPage />;

  const [member, taken] = await Promise.all([getCurrentMember(), placesTaken(event.id)]);
  const availability = eventAvailability(event);
  const soldOut = taken.men + taken.women >= event.maxMen + event.maxWomen;
  return (
    <>
      {availability !== 'not-open' && <JsonLd data={eventJsonLd(event, { availability, soldOut })} />}
      {/* A member's page depends on them (booked, age, friends), and one that
          can't be booked says why, so those load as before. */}
      <EventPage preview={member || availability !== 'open' ? undefined : <EventPreview event={{ ...event, cost: event.cost.toString() }} />} />
    </>
  );
}
