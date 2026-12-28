'use client';

import { useState, useEffect, type ReactNode } from 'react';
import MemberEventsBrowser from '@/components/MemberEventsBrowser';
import EventGrid, { type EventListItem } from '@/components/site/EventGrid';
import { Card, Container, PageHero, PageLoader } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';

/**
 * `preview` is the same list made on the server for a logged-out visitor
 * (page.tsx), shown until this page has loaded its own, and kept if that
 * fails: search engines used to read only "Loading events…", or the
 * connection error, here.
 */
export default function EventsPage({ preview }: { preview?: ReactNode }) {
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  // The list couldn't be loaded (no connection, or the server failed): said,
  // with Try again. It used to read "No upcoming events right now", as if
  // the calendar were empty.
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch('/api/events').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      // Public endpoint — returns { member: null } when logged out rather than
      // failing, so this is safe for anonymous visitors.
      fetch('/api/auth/me').then((r) => r.json()).catch(() => ({ member: null })),
    ])
      .then(([eventData, meData]) => {
        if (Array.isArray(eventData)) setEvents(eventData);
        else setLoadFailed(true);
        if (meData?.member) setLoggedIn(true);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHero title="Upcoming Events" lead="Find a speed dating event near you." />

      <section className="pb-[clamp(56px,6.7vw,96px)] pt-[clamp(24px,3.9vw,56px)]">
        {(loading || (loadFailed && !loggedIn)) && preview && <Container>{preview}</Container>}
        {loading && !preview && (
          <Container>
            <PageLoader>Loading events…</PageLoader>
          </Container>
        )}
        {!loading && !loggedIn && loadFailed && !preview && (
          <Container>
            <Card className="mx-auto max-w-sm"><LoadFailed /></Card>
          </Container>
        )}
        {!loading && !loggedIn && !loadFailed && events.length === 0 && (
          <Container>
            <p className="text-base leading-relaxed text-ink-600">No upcoming events right now. Check back soon.</p>
          </Container>
        )}

        {/* Logged-out visitors get the plain list they always had. Members get
            the old site's layout: the events they're booked into, then what's
            on in their city in two tables, booked events first: events suitable
            for their age, then the others (Gil, item 16). */}
        {!loading && !loggedIn && events.length > 0 && <Container><EventGrid events={events} /></Container>}
        {!loading && loggedIn && (
          <Container>
            <MemberEventsBrowser showBookedList splitByAge />
          </Container>
        )}
      </section>
    </>
  );
}
