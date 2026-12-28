import type { Metadata } from 'next';
import { getCurrentMember } from '@/lib/auth';
import { pageMetadata } from '@/lib/seoMetadata';
import { upcomingEvents } from '@/lib/upcomingEvents';
import EventGrid from '@/components/site/EventGrid';
import EventsPage from './EventsPage';

// What Google and shared links show is edited in /admin/seo.
export const generateMetadata = (): Promise<Metadata> => pageMetadata('events');

export default async function Page() {
  // Members' lists depend on their age and bookings, so they load as before.
  if (await getCurrentMember()) return <EventsPage />;
  const events = await upcomingEvents(null);
  return <EventsPage preview={events.length ? <EventGrid events={events} /> : undefined} />;
}
