'use client';

import { useState, useEffect } from 'react';
import { listedEvent, type ListedEvent } from '@/components/site/EventGrid';
import { Card, PageLoader } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import MemberEvents, { MemberEventsFrame } from './MemberEvents';
import VisitorEvents from './VisitorEvents';

/**
 * `visitorEvents` is the list made on the server for a logged-out visitor
 * (page.tsx), shown until this page has loaded its own, and kept if that
 * fails: search engines used to read only "Loading events…", or the
 * connection error, here. `memberName` is the member's, for their greeting.
 */
export default function EventsPage({ visitorEvents, city, memberName }: { visitorEvents?: ListedEvent[]; city?: string; memberName?: string }) {
  const [events, setEvents] = useState(visitorEvents ?? null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [name, setName] = useState(memberName);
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
        if (meData?.member) { setLoggedIn(true); setName(meData.member.name); }
      })
      .finally(() => setLoading(false));
  }, []);

  // Logged-out visitors get every event, with filters. Members get their own page.
  if (events && !loggedIn) return <VisitorEvents events={events} city={city} visit={visitorEvents} />;

  if (loggedIn) return <MemberEvents name={name} />;
  return (
    <MemberEventsFrame name={name}>
      {loading ? (
        <PageLoader>Loading events…</PageLoader>
      ) : (
        // The list couldn't be loaded (no connection, or the server
        // failed): said, with Try again. It used to read "No upcoming
        // events right now", as if the calendar were empty.
        <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
      )}
    </MemberEventsFrame>
  );
}
