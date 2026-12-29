import type { Metadata } from 'next';
import { getCurrentMember } from '@/lib/auth';
import { pageMetadata } from '@/lib/seoMetadata';
import { upcomingEvents } from '@/lib/upcomingEvents';
import { listedEvent } from '@/components/site/EventGrid';
import EventsPage from './EventsPage';

// What Google and shared links show is edited in /admin/seo.
export const generateMetadata = (): Promise<Metadata> => pageMetadata('events');

export default async function Page({ searchParams }: { searchParams: Promise<{ city?: string | string[] }> }) {
  // Members' lists depend on their age and bookings, so they load as before.
  const member = await getCurrentMember();
  if (member) return <EventsPage memberName={member.name} />;
  const { city } = await searchParams;
  return <EventsPage visitorEvents={(await upcomingEvents(null)).map(listedEvent)} city={typeof city === 'string' ? city : undefined} />;
}
