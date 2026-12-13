import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { getCurrentMember } from '@/lib/auth';
import { publicUpcomingWhere } from '@/lib/eventAvailability';
import { eventPath } from '@/lib/eventUrl';
import { pageMetadata } from '@/lib/seoMetadata';
import EventGrid from '@/components/site/EventGrid';
import EventsPage from './EventsPage';

// What Google and shared links show is edited in /admin/seo.
export const generateMetadata = (): Promise<Metadata> => pageMetadata('events');

export default async function Page() {
  // Members' lists depend on their age and bookings, so they load as before.
  if (await getCurrentMember()) return <EventsPage />;
  const events = await prisma.event.findMany({
    where: publicUpcomingWhere(),
    // Only what the cards show, as /api/events gives it (src/lib/publicEvent.ts).
    select: {
      id: true, number: true, draft: true, visibility: true, name: true, description: true, photoUrl: true, startsAt: true, ageMin: true, ageMax: true,
      theme: { select: { name: true } }, city: { select: { name: true } },
      venue: { select: { name: true, address: true, imageUrl: true, description: true } },
    },
    orderBy: { startsAt: 'asc' },
  });
  const preview = events.length
    ? <EventGrid events={events.map((e) => ({ ...e, path: eventPath(e), startsAt: e.startsAt.toISOString(), bookedByMe: false }))} />
    : undefined;
  return <EventsPage preview={preview} />;
}
