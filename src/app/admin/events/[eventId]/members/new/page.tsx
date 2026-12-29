'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button, Loader, BackLink, TitleRow, FORM_PANEL } from '@/components/ui';
import Gone from '@/components/admin/Gone';
import PaidFields, { BLANK_PAID } from '@/components/admin/PaidFields';
import { useAdminEvent } from '@/components/admin/useAdminEvent';
import { ButtonLink, linkClass } from '@/components/site/button';
import { FormError, Notice } from '@/components/site/form';
import { venueLine } from '@/lib/venue';
import { NETWORK_ERROR } from '@/lib/networkError';
import { eventClock } from '@/lib/timezone';
import { openAfresh } from '@/lib/openAfresh';
import NewMemberFields, { BLANK_NEW_MEMBER } from '@/components/NewMemberFields';

interface EventSummary {
  id: string; name: string; startsAt: string; cost: string; cityId: string;
  venue: { name: string; address: string | null }; city: { name: string }; status: string;
}
interface City { id: string; name: string; }

/**
 * "Add a new member" — for someone NOT yet registered: creates their account
 * and books them into this event in one go. Already-registered people go
 * through "Add a new booking" instead (the API refuses a duplicate email and
 * says so).
 */
export default function AddMemberPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [cities, setCities] = useState<City[]>([]);
  const [form, setForm] = useState({ ...BLANK_NEW_MEMBER, ...BLANK_PAID });
  // Default location to the event's city and the amount to the ticket price.
  const { event, gone } = useAdminEvent<EventSummary>(eventId, (e) => setForm((f) => ({ ...f, cityId: e.cityId, paidAmount: String(Number(e.cost)) })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[] | null>(null);

  useEffect(() => { fetch('/api/cities').then((r) => r.json()).then(setCities).catch(() => {}); }, []);

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/admin/events/${eventId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, paidAmount: Number(form.paidAmount || 0) }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res) { setSaving(false); setError(NETWORK_ERROR); return; }
    if (!res.ok) { setSaving(false); setError(typeof data.error === 'string' ? data.error : 'Please check the member details.'); return; }

    // Anything that was meant to go out but didn't — the member and booking
    // ARE saved; this is only who to follow up with by hand.
    const n = data.notified ?? {};
    const missed: string[] = [];
    if (n.bookingEmail === false) missed.push('the booking confirmation email (with how to log in)');
    if (n.verificationEmail === false) missed.push('the email confirmation link');
    if (n.verificationSms === false) missed.push('the mobile confirmation code');
    if (missed.length === 0) {
      openAfresh(`/admin/events/${eventId}/bookings`);
      return;
    }
    setSaving(false);
    setWarnings(missed.map((m) => `${data.member?.name ?? 'The member'} was added (badge #${data.badge}), but ${m} couldn’t be sent.`));
  }

  if (!event) return gone ? <Gone why={gone} /> : <Loader />;

  const back = <BackLink href={`/admin/events/${eventId}`} className="!-mb-2.5">Back to event</BackLink>;
  // Nobody can be booked into a cancelled event (the server refuses too).
  if (event.status === 'CANCELLED') {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <TitleRow title="Add a new member" />
        <Notice tone="bad"><p className="font-bold">This event was cancelled, so nobody can be booked into it.</p></Notice>
      </div>
    );
  }
  // The event's date on its city's clock, as it's advertised.
  const clock = eventClock(event.startsAt, event.city.name);

  if (warnings) {
    return (
      <div role="status" className="flex flex-col items-start gap-6">
        <TitleRow title="Member added" />
        <Notice tone="warn" className="flex flex-col gap-2">
          {warnings.map((w) => <p key={w}>{w}</p>)}
          <p className="font-bold">Please contact them directly.</p>
        </Notice>
        <ButtonLink href={`/admin/events/${eventId}/bookings`} size="card">View bookings</ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {back}
      <TitleRow
        title="Add a new member"
        help={(
          <>
            Registers them and books them into {event.name}&nbsp;· {venueLine(event.venue)}&nbsp;·{' '}
            <span className="whitespace-nowrap">{clock.date({ weekday: 'short', day: 'numeric', month: 'short' })}.</span><br />
            Already a member? <Link href={`/admin/events/${eventId}/bookings/new`} className={linkClass}>Add a new booking</Link> instead.
          </>
        )}
      />

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="member-title" className={FORM_PANEL}>
          <h2 id="member-title" className="mb-4 text-step text-ink">Member details</h2>
          <NewMemberFields form={form} set={set} cities={cities} confirmationNote="Either way, they’re booked into this event now." />
        </section>

        <section aria-labelledby="booking-title" className={FORM_PANEL}>
          <h2 id="booking-title" className="mb-4 text-step text-ink">Booking</h2>
          <PaidFields form={form} set={set} then="save" />
          <p className="mb-5 leading-[1.45] text-ink-soft">
            They&apos;re booked in as paid and emailed a booking confirmation, which also says how to log in with this password or choose their own.
          </p>
          {error && <FormError className="mb-4">{error}</FormError>}
          <Button type="submit" disabled={saving} loading={saving} className="w-full">{saving ? 'Saving…' : 'Create member & add to event'}</Button>
        </section>
      </form>
    </div>
  );
}
