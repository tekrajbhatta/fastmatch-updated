'use client';

import { useState, useEffect } from 'react';
import MemberEventsBrowser from '@/components/MemberEventsBrowser';
import { listedEvent, type ListedEvent } from '@/components/site/EventGrid';
import { Card, Container, PageHero, PageLoader } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import VisitorEvents from './VisitorEvents';

/**
 * `visitorEvents` is the list made on the server for a logged-out visitor
 * (page.tsx), shown until this page has loaded its own, and kept if that
 * fails: search engines used to read only "Loading events…", or the
 * connection error, here.
 */
export default function EventsPage({ visitorEvents, city }: { visitorEvents?: ListedEvent[]; city?: string }) {
  const [events, setEvents] = useState(visitorEvents ?? null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/events').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      // Public endpoint — returns { member: null } when logged out rather than
      // failing, so this is safe for anonymous visitors.
      fetch('/api/auth/me').then((r) => r.json()).catch(() => ({ member: null })),
    ])
      .then(([eventData, meData]) => {
        if (Array.isArray(eventData)) setEvents(eventData.map(listedEvent));
        if (meData?.member) setLoggedIn(true);
      })
      .finally(() => setLoading(false));
  }, []);

  // Logged-out visitors get every event, with filters. Members get the old
  // site's layout: the events they're booked into, then what's on in their
  // city in two tables, booked events first: events suitable for their age,
  // then the others (Gil, item 16).
  if (events && !loggedIn) return <VisitorEvents events={events} city={city} visit={visitorEvents} />;

  return (
    <>
      <PageHero title="Upcoming Events" lead="Find a speed dating event near you." />
      <section className="pb-[clamp(56px,6.7vw,96px)] pt-[clamp(24px,3.9vw,56px)]">
        <Container>
          {loading ? (
            <PageLoader>Loading events…</PageLoader>
          ) : loggedIn ? (
            <MemberEventsBrowser showBookedList splitByAge />
          ) : (
            // The list couldn't be loaded (no connection, or the server
            // failed): said, with Try again. It used to read "No upcoming
            // events right now", as if the calendar were empty.
            <Card className="mx-auto max-w-sm"><LoadFailed /></Card>
          )}
        </Container>
      </section>
    </>
  );
}
