'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Button, Card, Field, Loader, BackLink, TitleRow, FORM_PANEL } from '@/components/ui';
import Gone from '@/components/admin/Gone';
import PaidFields, { BLANK_PAID, type PaidForm } from '@/components/admin/PaidFields';
import { useAdminEvent } from '@/components/admin/useAdminEvent';
import { ButtonLink, linkClass } from '@/components/site/button';
import { FormError, Notice, SearchInput } from '@/components/site/form';
import { LoadingNote } from '@/components/site/layout';
import { calculateAge } from '@/lib/age';
import { venueLineWithCity } from '@/lib/venue';
import { NETWORK_ERROR } from '@/lib/networkError';
import { eventClock } from '@/lib/timezone';
import { openAfresh } from '@/lib/openAfresh';

interface EventSummary {
  id: string; name: string; startsAt: string; cost: string;
  maxMen: number; maxWomen: number; menBooked: number; womenBooked: number;
  venue: { name: string; address: string | null }; city: { name: string }; status: string;
}
interface MemberHit {
  id: string; name: string; email: string; mobile: string;
  gender: 'MALE' | 'FEMALE'; dateOfBirth: string; city: { name: string } | null;
}
interface AddResult {
  added: { memberId: string; name: string; badge: number; notified: boolean }[];
  skipped: { memberId: string; name: string | null; reason: string }[];
}

/**
 * "Add a new booking" — books members who are ALREADY registered. Search,
 * tick as many people as needed (the selection survives new searches, so a
 * group can be gathered one name at a time), set how they paid, add them all.
 * Someone who isn't registered yet goes through "Add a new member" instead.
 */
export default function AddBookingPage() {
  const { eventId } = useParams<{ eventId: string }>();
  // Same default as the old admin: the ticket price, before any discount.
  const { event, gone } = useAdminEvent<EventSummary>(eventId, (e) => setPaid((p) => ({ ...p, paidAmount: String(Number(e.cost)) })));
  const [bookedIds, setBookedIds] = useState<Set<string>>(new Set());
  const [otherStatus, setOtherStatus] = useState<Map<string, string>>(new Map());

  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<MemberHit[]>([]);
  const [searching, setSearching] = useState(false);
  // No answer: not the same as nobody by that name.
  const [searchFailed, setSearchFailed] = useState(false);
  const latestQuery = useRef('');

  const [selected, setSelected] = useState<MemberHit[]>([]);
  const [paid, setPaid] = useState<PaidForm>(BLANK_PAID);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AddResult | null>(null);

  function loadBooked() {
    fetch(`/api/admin/events/${eventId}/bookings`).then((r) => r.json()).then((rows: { memberId: string; status: string }[]) => {
      // Only a paid booking counts. Adding someone with an unpaid online
      // booking confirms that one; a cancelled or refunded one is reopened.
      setBookedIds(new Set(rows.filter((b) => b.status === 'CONFIRMED').map((b) => b.memberId)));
      setOtherStatus(new Map(rows.filter((b) => b.status !== 'CONFIRMED').map((b) => [b.memberId, b.status])));
    }).catch(() => {});
  }

  useEffect(() => { loadBooked(); }, [eventId]);

  // All at once: left to the effect below, "not registered yet" could show
  // for a moment before the search had even started.
  function type(value: string) {
    const enough = value.trim().length >= 2;
    setQuery(value);
    setSearchFailed(false);
    setSearching(enough);
    if (!enough) setHits([]);
  }

  // Debounced search. Anything older than the latest keystroke is dropped
  // when it lands, so a slow early request can't overwrite newer results.
  useEffect(() => {
    const q = query.trim();
    latestQuery.current = q;
    if (q.length < 2) return;
    const timer = setTimeout(() => {
      fetch(`/api/admin/members?search=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((data) => {
          if (latestQuery.current !== q) return;
          setHits(Array.isArray(data.members) ? data.members : []);
          setSearching(false);
        })
        .catch(() => { if (latestQuery.current === q) { setSearching(false); setSearchFailed(true); } });
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const isSelected = (id: string) => selected.some((m) => m.id === id);
  function toggle(m: MemberHit) {
    setResult(null);
    setSelected((s) => (s.some((x) => x.id === m.id) ? s.filter((x) => x.id !== m.id) : [...s, m]));
  }

  async function handleAdd() {
    setError(null);
    setResult(null);
    setSubmitting(true);
    const res = await fetch(`/api/admin/events/${eventId}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberIds: selected.map((m) => m.id), paymentMethod: paid.paymentMethod, paidAmount: Number(paid.paidAmount || 0), checkedIn: paid.checkedIn }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res) { setSubmitting(false); setError(NETWORK_ERROR); return; }
    if (!res.ok) { setSubmitting(false); setError(typeof data.error === 'string' ? data.error : 'Could not add those bookings.'); return; }

    const r = data as AddResult;
    // Everyone in and everyone emailed: straight to the list, where they now appear.
    if (r.skipped.length === 0 && r.added.every((a) => a.notified)) {
      openAfresh(`/admin/events/${eventId}/bookings`);
      return;
    }
    setSubmitting(false);
    // Otherwise stay, say exactly what happened, and keep only the people who
    // weren't added selected, so the admin can deal with them.
    setResult(r);
    const addedIds = new Set(r.added.map((a) => a.memberId));
    setSelected((s) => s.filter((m) => !addedIds.has(m.id)));
    loadBooked();
  }

  if (!event) return gone ? <Gone why={gone} /> : <Loader />;

  const back = <BackLink href={`/admin/events/${eventId}`} className="!-mb-2.5">Back to event</BackLink>;
  // On the event city's clock, as it's advertised.
  const clock = eventClock(event.startsAt, event.city.name);
  const which = (
    <>
      {event.name}&nbsp;· {venueLineWithCity(event.venue, event.city.name)}&nbsp;·{' '}
      <span className="whitespace-nowrap">{clock.date({ weekday: 'short', day: 'numeric', month: 'short' })}, {clock.time}</span>{clock.note && ` (${clock.note})`}
    </>
  );
  // Nobody can be booked into a cancelled event (the server refuses too).
  if (event.status === 'CANCELLED') {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <TitleRow title="Add a new booking" help={which} />
        <Notice tone="bad"><p className="font-bold">This event was cancelled, so nobody can be booked into it.</p></Notice>
      </div>
    );
  }

  const selMen = selected.filter((m) => m.gender === 'MALE').length;
  const selWomen = selected.length - selMen;
  const q = query.trim();

  return (
    <div className="flex flex-col gap-6">
      {back}
      <TitleRow
        title="Add a new booking"
        help={<>{which}<br />Booked so far: <strong className="font-bold text-ink">{event.menBooked} of {event.maxMen} men · {event.womenBooked} of {event.maxWomen} women</strong></>}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
        <section aria-label="Find members" className={FORM_PANEL}>
          <Field label="Find registered members" boxId="find-members">
            <SearchInput low id="find-members" autoFocus autoComplete="off" value={query} onChange={(e) => type(e.target.value)} placeholder="Name, email or mobile" />
          </Field>

          {q.length === 1 && <p className="text-ink-soft">Keep typing…</p>}
          {searching && <LoadingNote>Searching…</LoadingNote>}
          {searchFailed && <FormError>{NETWORK_ERROR}</FormError>}

          {!searching && !searchFailed && q.length >= 2 && hits.length === 0 && (
            <Notice>
              <p className="font-bold text-ink">The member is not registered yet.</p>
              <p className="mt-1">
                Nobody matches &ldquo;{q}&rdquo;.{' '}
                <Link href={`/admin/events/${eventId}/members/new`} className={linkClass}>Add them as a new member</Link>{' '}
                to register and book them in one step.
              </p>
            </Notice>
          )}

          {!searching && !searchFailed && hits.length > 0 && (
            <ul className="max-h-[440px] overflow-y-auto rounded-tile border border-line">
              {hits.map((m) => {
                const already = bookedIds.has(m.id);
                const other = otherStatus.get(m.id);
                return (
                  <li key={m.id} className="border-b border-line last:border-b-0">
                    <label className={`flex min-h-[64px] items-center gap-3.5 px-4 py-3 leading-[1.4] text-ink-soft transition-colors ${already ? 'cursor-not-allowed bg-row-inactive' : 'cursor-pointer hover:bg-mist has-[:checked]:bg-lilac'}`}>
                      <input type="checkbox" disabled={already} checked={already || isSelected(m.id)} onChange={() => toggle(m)} className="h-5 w-5 flex-none rounded focus-ring" />
                      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <span className="min-w-0 flex-[1_1_220px] [overflow-wrap:anywhere]">
                          <span className="block"><span className="font-bold text-ink">{m.name}</span> · {m.gender === 'MALE' ? 'Male' : 'Female'} · {calculateAge(new Date(m.dateOfBirth))}{m.city ? ` · ${m.city.name}` : ''}</span>
                          <span className="block">{m.email}</span>
                          {m.mobile.trim() && <span className="block whitespace-nowrap">{m.mobile}</span>}
                        </span>
                        {already && <span className="font-bold">Already booked</span>}
                        {!already && other === 'PENDING' && <span>Unpaid online booking: adding confirms it</span>}
                        {!already && (other === 'CANCELLED' || other === 'REFUNDED') && <span>{other === 'CANCELLED' ? 'Cancelled' : 'Cancelled – refunded'}: adding reopens it</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="selected-title" className={FORM_PANEL}>
            <h2 id="selected-title" className="mb-3 text-h2-admin text-ink">
              Selected{selected.length > 0 && <span className="font-semibold text-ink-soft">: {selected.length} ({selMen} {selMen === 1 ? 'man' : 'men'}, {selWomen} {selWomen === 1 ? 'woman' : 'women'})</span>}
            </h2>
            {selected.length === 0 ? (
              <p className="mb-5 text-ink-soft">Nobody yet. Tick members in the search results.</p>
            ) : (
              <ul className="mb-5 flex flex-wrap gap-2">
                {selected.map((m) => (
                  <li key={m.id} className="inline-flex min-h-[44px] max-w-full items-center rounded-full bg-lilac pl-4 font-bold text-plum">
                    <span className="min-w-0 break-words py-1.5 leading-tight">{m.name}</span>
                    <button type="button" onClick={() => toggle(m)} aria-label={`Remove ${m.name}`} className="flex h-11 w-11 flex-none items-center justify-center rounded-full transition-colors hover:bg-lilac-deep focus-ring"><Icon name="close" size={16} strokeWidth={2.4} /></button>
                  </li>
                ))}
              </ul>
            )}

            <PaidFields form={paid} set={(patch) => setPaid((p) => ({ ...p, ...patch }))} then="add the booking here" />
            <p className="mb-5 leading-[1.45] text-ink-soft">
              Applies to everyone selected. Each person is booked in as paid, emailed a booking confirmation, and can be
              adjusted individually on the bookings page afterwards.
            </p>

            {error && <FormError className="mb-4">{error}</FormError>}
            <Button type="button" onClick={handleAdd} disabled={submitting || selected.length === 0} loading={submitting} className="w-full">
              {submitting ? 'Adding…' : selected.length <= 1 ? 'Add booking' : `Add ${selected.length} bookings`}
            </Button>
          </section>

          {result && (
            <div role="status">
              <Card className="flex flex-col gap-4">
                {result.added.length > 0 && (
                  <div>
                    <p className="font-bold text-moss">Added {result.added.length}:</p>
                    <ul className="mt-1 list-outside list-disc space-y-1 break-words pl-5 leading-[1.45] text-ink-soft">
                      {result.added.map((a) => (
                        <li key={a.memberId}>
                          {a.name} (badge #{a.badge})
                          {!a.notified && <span className="font-semibold text-error">: confirmation email couldn&apos;t be sent, so let them know directly</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {result.skipped.length > 0 && (
                  <div>
                    <p className="font-bold text-error">Not added {result.skipped.length}:</p>
                    <ul className="mt-1 list-outside list-disc space-y-1 break-words pl-5 leading-[1.45] text-ink-soft">
                      {result.skipped.map((x) => <li key={x.memberId}>{x.name ?? 'Unknown member'}: {x.reason}</li>)}
                    </ul>
                  </div>
                )}
                <ButtonLink href={`/admin/events/${eventId}/bookings`} variant="secondary" size="card" className="self-start">View bookings</ButtonLink>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
