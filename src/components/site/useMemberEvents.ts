import { useEffect, useState } from 'react';
import type { BookedEvent } from '@/components/site/BookedTicket';
import type { EventListItem } from '@/components/site/EventGrid';
import { calculateAge } from '@/lib/age';
import { orderForMember, splitBySuitability } from '@/lib/memberEvents';

export interface City { id: string; name: string }
type MemberEvent = EventListItem & { startsAt: string; cost: string | number; cityId: string };

interface Loaded {
  events: MemberEvent[];
  cities: City[];
  /** Null when it isn't known who's asking. */
  age: number | null;
  homeCityId: string | null;
  booked: BookedEvent[];
}

/**
 * What's on for the logged-in member, for Upcoming Events and My Match
 * History: the events of their own city (or another, or all of them), the
 * ones they're booked into first, split by whether they're for their age
 * (Gil, item 16). `withBookings` also loads their bookings, which stay until
 * midnight on each night: the events list drops an event as soon as it starts.
 */
export function useMemberEvents({ withBookings }: { withBookings: boolean }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  // '' = every location
  const [cityId, setCityId] = useState('');

  useEffect(() => {
    // A server error counts as not loading, the same as no connection: an
    // empty answer used to show empty lists, as if nothing were on.
    const list = (url: string) => fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json();
    });
    Promise.all([
      list('/api/events'),
      fetch('/api/auth/me').then((r) => r.json()).catch(() => ({ member: null })),
      list('/api/cities'),
      // Waited for, so the tickets don't push the page down once it's there.
      withBookings ? list('/api/account/bookings').catch(() => []) : [],
    ]).then(([events, me, cities, booked]) => {
      // No city of their own (imported from the old site): every location.
      setCityId(me?.member?.cityId ?? '');
      setData({
        events: Array.isArray(events) ? events : [],
        cities: Array.isArray(cities) ? cities : [],
        age: me?.member ? calculateAge(new Date(me.member.dateOfBirth)) : null,
        homeCityId: me?.member?.cityId ?? null,
        booked: me?.member && Array.isArray(booked) ? booked : [],
      });
    }).catch(() => setFailed(true));
  }, [withBookings]);

  if (!data) return { failed, loaded: null };
  const rows = orderForMember(data.events, cityId || null);
  return {
    failed,
    loaded: {
      ...data,
      rows,
      ...(data.age === null ? { suitable: rows, other: [] } : splitBySuitability(rows, data.age)),
      cityId,
      setCityId,
      /** "Sydney", or "all locations" */
      where: cityId ? data.cities.find((c) => c.id === cityId)?.name ?? 'your city' : 'all locations',
      showCity: !cityId,
    },
  };
}
