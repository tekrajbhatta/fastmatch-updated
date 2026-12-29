'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button, Card, Loader, BackLink, TitleRow, FORM_PANEL } from '@/components/ui';
import EventFields, { type EventForm, type EventVenue } from '@/components/admin/EventFields';
import { ButtonLink, linkClass } from '@/components/site/button';
import { FormError, Notice } from '@/components/site/form';
import { DonePage } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import { toDateTimeLocalValue, fromDateTimeLocalValue } from '@/lib/datetime';
import { checkInWindow } from '@/lib/eventNight';
import { NETWORK_ERROR } from '@/lib/networkError';
import { timeZoneForCity } from '@/lib/timezone';
import { checkEventFields, eventNumbers, EVENT_NUMBER_FIELDS, CHECK_FIELDS, type EventFieldErrors } from '@/lib/eventInput';
import { useCityChoices } from '@/components/StaffContext';

interface City { id: string; name: string; }
interface Theme { id: string; name: string; }

export default function EditEventPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const router = useRouter();
  const [cities, setCities] = useState<City[]>([]);
  // A franchisee's events stay in their own locations (src/lib/staff.ts).
  const cityChoices = useCityChoices(cities);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [venues, setVenues] = useState<EventVenue[]>([]);
  const [form, setForm] = useState<EventForm | null>(null);
  // Not there (or not in a franchisee's locations), or the site couldn't be
  // reached: both used to say "Loading event…" for good.
  const [missing, setMissing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // What's wrong with each box, shown under it — the same rules as New event.
  const [fieldErrors, setFieldErrors] = useState<EventFieldErrors>({});
  // Rescheduling notifies every confirmed booking. Individual sends can fail
  // without failing the save, so the admin is told who to chase manually
  // instead of the failures only reaching the server log.
  const [notifyFailures, setNotifyFailures] = useState<{ member: string; channel: string }[]>([]);
  // Set when arriving from "Duplicate event". Read from the URL directly
  // rather than useSearchParams, which would need a Suspense boundary.
  const [copiedFrom, setCopiedFrom] = useState<string | null>(null);
  const [isDraft, setIsDraft] = useState(false);
  const [isCancelled, setIsCancelled] = useState(false);
  // Matches worked out and sent: its date stays as it is (duplicate it to run it again).
  const [isClosed, setIsClosed] = useState(false);
  // Check-in has opened: "No check-in or matches" can't be switched on or off now.
  const [noMatchesLock, setNoMatchesLock] = useState<{ savedNoMatches: boolean } | null>(null);
  // The start time as loaded. Saving with the date, time and city untouched
  // sends this back exactly, so the "has the time changed?" check can't be
  // tripped (it texts every attendee) by a value that only looks the same.
  const loaded = useRef<{ startsAt: string; wall: string; cityId: string; cityName: string; venueId: string; visibility: string; attendees: number } | null>(null);
  // Saving a new time or venue emails and texts every paid attendee: the
  // admin is asked first. Hiding the event tells nobody (Gil, Q3).
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);
  const [notifiedAbout, setNotifiedAbout] = useState<{ time: boolean; venue: boolean } | null>(null);
  useEffect(() => {
    setCopiedFrom(new URLSearchParams(window.location.search).get('copiedFrom'));
  }, []);

  useEffect(() => {
    const failed = () => setLoadFailed(true);
    fetch('/api/cities').then((r) => r.json()).then(setCities).catch(failed);
    fetch('/api/event-themes').then((r) => r.json()).then(setThemes).catch(failed);
    fetch('/api/admin/venues').then((r) => r.json()).then(setVenues).catch(failed);
    fetch(`/api/admin/events/${eventId}`).then((r) => {
      if (r.status === 404) setMissing(true);
      else if (!r.ok) throw new Error(`${r.status}`);
      return r.ok ? r.json() : null;
    }).then((e: any) => {
      if (e) {
        setIsDraft(!!e.draft);
        setIsCancelled(e.status === 'CANCELLED');
        setIsClosed(!!e.matchesCalculated);
        setNoMatchesLock(new Date() >= checkInWindow({ startsAt: e.startsAt, city: e.city }).opens ? { savedNoMatches: e.ratingAudience === 'NO_MATCHES' } : null);
        // Shown on the event city's clock, as it's advertised.
        const wall = toDateTimeLocalValue(e.startsAt, timeZoneForCity(e.city?.name));
        loaded.current = {
          startsAt: e.startsAt, wall, cityId: e.cityId, cityName: e.city?.name ?? '',
          venueId: e.venueId, visibility: e.visibility, attendees: (e.menBooked ?? 0) + (e.womenBooked ?? 0),
        };
        setForm({
          name: e.name, description: e.description ?? '', photoUrl: e.photoUrl ?? '', themeId: e.themeId, cityId: e.cityId, venueId: e.venueId,
          startsAt: wall, ageMin: e.ageMin, ageMax: e.ageMax,
          maxMen: e.maxMen, maxWomen: e.maxWomen, cost: e.cost,
          expenses: e.expenses ?? '', visibility: e.visibility, confirmed: !!e.confirmed,
          fastmatchDiscounts: e.fastmatchDiscounts ?? true, groupDiscounts: e.groupDiscounts ?? true,
          ratingAudience: e.ratingAudience ?? 'OPPOSITE_GENDER',
          offering: e.offering ?? 'NONE',
          metaTitle: e.metaTitle ?? '', metaDescription: e.metaDescription ?? '', keywords: e.keywords ?? '',
        });
      }
    }).catch(failed);
  }, [eventId]);

  // The city whose clock the start time is on (the loaded event's own city
  // until the list of cities arrives).
  const cityName: string | undefined = form
    ? cities.find((c) => c.id === form.cityId)?.name ?? (form.cityId === loaded.current?.cityId ? loaded.current?.cityName : undefined)
    : undefined;

  async function handleSave(e: React.FormEvent, confirmed = false) {
    e.preventDefault();
    if (!form) return;
    setError(null);
    setFieldErrors({});
    setNotifyFailures([]);
    const was = loaded.current;
    // A closed event keeps its start time exactly, even if its city is corrected.
    const startsAt = was && (isClosed || (form.startsAt === was.wall && form.cityId === was.cityId))
      ? was.startsAt
      : fromDateTimeLocalValue(form.startsAt, timeZoneForCity(cityName));
    const body = {
      ...form,
      // An empty box is null: reported for a maximum, and clears the expenses.
      ...eventNumbers(form, [...EVENT_NUMBER_FIELDS]),
      startsAt: startsAt ?? '',
      // Saving this form is what takes a duplicated event out of draft.
      draft: false,
    };
    const checked = checkEventFields(body);
    if (!checked.ok) { setFieldErrors(checked.fieldErrors); setError(CHECK_FIELDS); setPendingNotice(null); return; }

    // The same two changes the server notifies about (see its PATCH) — not
    // for an event that has already started: that's a correction, nobody is told.
    if (!confirmed && was && was.attendees > 0 && new Date(was.startsAt).getTime() > Date.now()) {
      const changes = [
        new Date(startsAt).getTime() !== new Date(was.startsAt).getTime() && 'the new date and time',
        form.venueId !== was.venueId && 'the new venue',
      ].filter(Boolean) as string[];
      if (changes.length) {
        setPendingNotice(`This will email and text ${was.attendees} attendee${was.attendees === 1 ? '' : 's'} about ${changes.join(' and ')}.`);
        return;
      }
    }
    setPendingNotice(null);
    setSaving(true);
    const res = await fetch(`/api/admin/events/${eventId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null);
    // No answer, or not the site's own (it's restarting): it turned for good.
    const data = await res?.json().catch(() => null);
    setSaving(false);
    if (!res || !data) { setPendingNotice(null); setError(NETWORK_ERROR); return; }
    if (!res.ok) {
      setFieldErrors(data.fieldErrors ?? {});
      setPendingNotice(null);
      setError(typeof data.error === 'string' ? data.error : 'Please check your details.');
      return;
    }
    // The event IS saved either way — stay on the page only to show who
    // didn't get their notification.
    if (Array.isArray(data.notifyFailures) && data.notifyFailures.length > 0) {
      setNotifyFailures(data.notifyFailures);
      setNotifiedAbout(data.notifiedAbout ?? null);
      return;
    }
    router.push(`/admin/events/${eventId}`);
  }

  if (missing) {
    return (
      <DonePage inside problem title="We couldn't find that event" text="It may have been deleted.">
        <ButtonLink href="/admin/events" block>Back to events</ButtonLink>
      </DonePage>
    );
  }
  if (loadFailed) return <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>;
  if (!form) return <Loader label="Loading event…" />;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/admin/events/${eventId}`} className="!-mb-2.5">Back to event</BackLink>
      <TitleRow title="Edit event" />
      {isCancelled && (
        <Notice tone="bad"><p className="font-bold">This event was cancelled. It isn&apos;t on the site and can&apos;t be booked.</p></Notice>
      )}
      {isDraft && (
        <Notice tone="warn">
          <strong>{copiedFrom ? `This is a copy of event #${copiedFrom}, saved as a draft.` : 'This event is a draft.'}</strong>{' '}
          It isn&apos;t visible to the public or bookable until you save this form, so change the date and anything else first.
        </Notice>
      )}
      <form onSubmit={handleSave} className={FORM_PANEL}>
        <EventFields
          form={form}
          onChange={(patch) => setForm((f) => f && { ...f, ...patch })}
          onCity={(cityId) => setForm((f) => f && { ...f, cityId })}
          themes={themes}
          cities={cityChoices}
          venues={venues}
          cityName={cityName}
          errors={fieldErrors}
          closed={isClosed}
          noMatchesLock={noMatchesLock}
          venueHelp={() => <>Only venues in the selected city are listed. <Link href="/admin/venues" className={linkClass}>Manage venues</Link></>}
          visibilityHelp={<>Untick to take it off the site, so it can&apos;t be booked online. Nothing else changes: bookings stay and nobody is told. To call it off, use &ldquo;Cancel event&rdquo; on the event&apos;s page.</>}
        />

        {error && <FormError className="mb-5">{error}</FormError>}
        {notifyFailures.length > 0 && (
          <div role="status" className="mb-5">
            <Notice tone="warn">
              <p className="font-bold">Event saved, but {notifyFailures.length} notification{notifyFailures.length === 1 ? '' : 's'} couldn&apos;t be sent:</p>
              <ul className="my-1 list-inside list-disc">
                {notifyFailures.map((f, i) => <li key={i}>{f.member} ({f.channel.toUpperCase()})</li>)}
              </ul>
              <p>
                Please contact them directly about{' '}
                {[notifiedAbout?.time && 'the new date and time', notifiedAbout?.venue && 'the new venue'].filter(Boolean).join(' and ') || 'the change'}.
              </p>
            </Notice>
          </div>
        )}
        <div className="border-t border-line pt-5">
          {pendingNotice ? (
            <Notice tone="warn" className="flex flex-col items-start gap-3">
              <p role="alert" className="font-bold">{pendingNotice}</p>
              <div className="flex flex-wrap gap-2.5">
                <Button type="button" onClick={(ev) => handleSave(ev, true)} disabled={saving} loading={saving}>{saving ? 'Saving…' : 'Save and notify them'}</Button>
                <Button type="button" variant="ghost" onClick={() => setPendingNotice(null)} disabled={saving}>Go back</Button>
              </div>
            </Notice>
          ) : (
            <Button type="submit" disabled={saving} loading={saving} className="max-sm:w-full">{saving ? 'Saving…' : 'Save changes'}</Button>
          )}
        </div>
      </form>
    </div>
  );
}
