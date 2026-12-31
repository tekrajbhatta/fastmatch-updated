'use client';

import { Fragment, useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { Button, Card, Field, Input, Select, Loader, BackLink, Badge, TableCard, Tick, TitleRow } from '@/components/ui';
import { ButtonLink, linkClass } from '@/components/site/button';
import { FormError, Notice, SearchInput } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import { calculateAge } from '@/lib/age';
import { PAYMENT_METHODS, paymentMethodLabel, bookingStatusLabel } from '@/lib/paymentMethod';
import { formatPrice } from '@/lib/price';
import { hasStripePayment } from '@/lib/stripePayment';
import { countOf } from '@/lib/plural';
import { checkInState } from '@/lib/eventNight';
import { eventLabel } from '@/lib/eventLabel';
import { NETWORK_ERROR } from '@/lib/networkError';
import { eventClock } from '@/lib/timezone';
import { useNarrowerThan } from '@/lib/useMediaQuery';
import { useStaff } from '@/components/StaffContext';

interface Booking {
  id: string; badge: number; status: string; paidAmount: string; checkedIn: boolean;
  paymentMethod: string | null;
  stripePaymentIntentId: string | null;
  confirmedAt: string | null;
  // The member who brought them, and how that member paid (for a friend's place).
  bookedBy: { paymentMethod: string | null; stripePaymentIntentId: string | null; confirmedAt: string | null; member: { name: string } } | null;
  pendingFriends: { name: string }[] | null;
  member: { name: string; email: string; mobile: string; gender: string; dateOfBirth: string };
}

export default function EventBookingsPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  // False until the first fetch returns, so the list doesn't claim to be empty while loading.
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // What came of the last save, shown on the booking it's about: at the top
  // of the page it was out of sight of someone further down the list. Bad, or
  // something to know about a save that worked (e.g. they'd just paid online).
  const [said, setSaid] = useState<{ id: string; text: string; bad: boolean } | null>(null);
  // Inline edit of one booking at a time — the host is standing at a door,
  // not filling in a form, so this opens in place rather than on another page.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState({ status: 'PENDING', paidAmount: '', checkedIn: false, paymentMethod: '' });
  // The status the booking had when the editor opened: the save is refused
  // if it has changed since (a card payment coming through, say).
  const [editFrom, setEditFrom] = useState<string | null>(null);
  const [savingBooking, setSavingBooking] = useState(false);
  // The card payment in Stripe behind the booking being edited, looked up
  // when its Edit row opens (the booking keeps only its payment page's id).
  // The event itself, for the night's check-in window (the "Check in" buttons).
  const [event, setEvent] = useState<{ number: number; name: string; theme: { name: string }; startsAt: string; status: string; city: { name: string } | null; ratingAudience: string } | null>(null);
  // The booking a "Check in" button is saving.
  const [checkingIn, setCheckingIn] = useState<string | null>(null);
  // The table's seven columns fit from here on; narrower, one card per booking.
  const asCards = useNarrowerThan(1190);
  const { isAdmin } = useStaff();
  // "Find a name or number": narrows the list as the host types, at the door.
  const [find, setFind] = useState('');
  // Redraws once a minute, so "Check in" appears when check-in opens without a reload.
  const [, setMinute] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMinute((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, []);
  const [stripePayment, setStripePayment] = useState<
    { state: 'loading' } | { state: 'none'; reason: string } | { state: 'failed' } | { state: 'found'; reference: string; url: string; paidBy: string | null } | null
  >(null);

  function loadBookings() {
    // A failed refresh (no signal at the venue, say) keeps the list that's showing.
    fetch(`/api/admin/events/${eventId}/bookings`).then((r) => r.json()).then((d) => { if (!Array.isArray(d)) throw new Error('no list'); setBookings(d); setLoaded(true); }).catch(() => setLoadFailed(true));
  }

  useEffect(() => {
    loadBookings();
    fetch(`/api/admin/events/${eventId}`).then((r) => (r.ok ? r.json() : null)).then((e) => e && setEvent(e)).catch(() => {});
  }, [eventId]);

  function startEdit(b: Booking) {
    setSaid(null);
    setEditingId(b.id);
    setEdit({ status: b.status, paidAmount: String(b.paidAmount), checkedIn: b.checkedIn, paymentMethod: b.paymentMethod ?? '' });
    setEditFrom(b.status);
    setStripePayment(null);
    // Stripe is Gil's account: a franchisee has no use for its links.
    if (isAdmin && hasStripePayment(b)) {
      setStripePayment({ state: 'loading' });
      fetch(`/api/admin/bookings/${b.id}/stripe`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => setStripePayment(d.payment ? { state: 'found', ...d.payment } : { state: 'none', reason: d.reason ?? '' }))
        .catch(() => setStripePayment({ state: 'failed' }));
    }
  }

  async function saveBooking(id: string) {
    setSaid(null);
    setSavingBooking(true);
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...edit, paidAmount: Number(edit.paidAmount || 0), paymentMethod: edit.paymentMethod || null, expectedStatus: editFrom }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSavingBooking(false);
    if (!res) { setSaid({ id, text: NETWORK_ERROR, bad: true }); return; }
    if (!res.ok) {
      setSaid({ id, text: typeof data.error === 'string' ? data.error : 'Could not save that booking.', bad: true });
      // Changed since it was opened: show it as it is now.
      if (data.changed) { setEditingId(null); loadBookings(); }
      return;
    }
    setEditingId(null);
    if (typeof data.notice === 'string') setSaid({ id, text: data.notice, bad: false });
    loadBookings();
  }

  // One tap at the door, during the night only (an hour before the start
  // until midnight, as for members): the same save as Edit with "Checked in"
  // ticked, the rest of the booking left as it is.
  async function checkIn(b: Booking) {
    setSaid(null);
    setCheckingIn(b.id);
    const res = await fetch(`/api/admin/bookings/${b.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: b.status, paidAmount: Number(b.paidAmount || 0), checkedIn: true, expectedStatus: b.status }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setCheckingIn(null);
    if (!res) { setSaid({ id: b.id, text: NETWORK_ERROR, bad: true }); return; }
    if (!res.ok) {
      setSaid({ id: b.id, text: typeof data.error === 'string' ? data.error : 'Could not check them in.', bad: true });
      if (data.changed) loadBookings();
      return;
    }
    loadBookings();
  }
  // No check-in or matches (a day at the races, say): nobody checks in, so
  // no "Check in" buttons, no checked-in count and no "Checked in" tick.
  const noCheckIn = event?.ratingAudience === 'NO_MATCHES';
  const nightOpen = !!event && event.status !== 'CANCELLED' && !noCheckIn && checkInState(event) === 'open';
  const canCheckIn = (b: Booking) => nightOpen && b.status === 'CONFIRMED' && !b.checkedIn;

  // During the night the list keeps itself up to date (every 20 seconds), so
  // members checking in on their phones show up without a reload. Not while a
  // booking is being edited, or while the page is in the background.
  useEffect(() => {
    if (!nightOpen || editingId) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') loadBookings(); }, 20000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nightOpen, editingId, eventId]);

  // Paid places only, matching the events list. (An unpaid online booking
  // also holds its places for the first 10 minutes of its payment page.)
  const paid = bookings.filter((b) => b.status === 'CONFIRMED');
  const men = paid.filter((b) => b.member.gender === 'MALE').length;
  const women = paid.filter((b) => b.member.gender === 'FEMALE').length;
  const unpaid = bookings.filter((b) => b.status === 'PENDING').length;
  const checkedInCount = paid.filter((b) => b.checkedIn).length;
  // Name, number, email or mobile (digits only, so spaces don't matter).
  const q = find.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, '');
  const shown = !q ? bookings : bookings.filter((b) =>
    b.member.name.toLowerCase().includes(q)
    || b.member.email.toLowerCase().includes(q)
    || (/^\d+$/.test(q) && (String(b.badge) === String(Number(q)) || b.member.mobile.replace(/\D/g, '').includes(qDigits))));

  const gender = (b: Booking) => (b.member.gender === 'MALE' ? 'Male' : 'Female');
  const off = (b: Booking) => b.status === 'CANCELLED' || b.status === 'REFUNDED';
  // Here already: pale green. Not coming: grey.
  const tone = (b: Booking) => (off(b) ? 'bg-row-inactive' : b.checkedIn ? 'bg-lime-pale' : 'bg-white');
  const number = (b: Booking) => String(b.badge).padStart(2, '0');

  // Tap to email or call (on a phone, straight from the door).
  const contact = `underline-offset-4 focus-ring rounded-sm ${asCards ? '-my-[11px] inline-flex min-h-[44px] min-w-0 items-center gap-2 font-semibold text-violet underline' : 'hover:underline'}`;
  const email = (b: Booking) => (
    <a href={`mailto:${b.member.email}`} className={contact}>{asCards && <Icon name="mail" size={16} className="flex-none" />}<span className="min-w-0 [overflow-wrap:anywhere]">{b.member.email}</span></a>
  );
  // Someone from the old site may have no mobile yet.
  const mobile = (b: Booking) => b.member.mobile.trim() && (
    <a href={`tel:${b.member.mobile.replace(/\s+/g, '')}`} className={`${contact} whitespace-nowrap`}>{asCards && <Icon name="phone" size={16} className="flex-none" />}{b.member.mobile}</a>
  );

  const statusDetails = (b: Booking) => {
    const label = bookingStatusLabel(b.status, formatPrice(b.paidAmount));
    // The card payment in Stripe (a friend's is the member's who brought them).
    const stripe = isAdmin && hasStripePayment(b) && (
      <a href={`/api/admin/bookings/${b.id}/stripe?open=1`} target="_blank" rel="noopener noreferrer" className={linkClass}>View in Stripe</a>
    );
    return (
      <div className="flex flex-col items-start gap-1.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          {b.status === 'CONFIRMED' ? <strong className="font-bold text-ink">{label}</strong>
            : <Badge tone={b.status === 'PENDING' ? 'amber' : b.status === 'CANCELLED' ? 'red' : 'muted'}>{label}</Badge>}
          <span>{paymentMethodLabel(b.paymentMethod)}</span>
          {b.checkedIn && <Badge tone="lime"><Icon name="check" size={16} strokeWidth={2.6} />Checked in</Badge>}
          {asCards && stripe}
        </div>
        {/* Unpaid: their friends aren't booked yet, and appear as
            their own rows once the payment goes through. */}
        {b.status === 'PENDING' && b.pendingFriends?.length ? (
          <span>+ {countOf(b.pendingFriends.length, 'friend', 'friends')} awaiting payment ({b.pendingFriends.map((f) => f.name).join(', ')})</span>
        ) : null}
        {!asCards && stripe}
      </div>
    );
  };

  const message = (b: Booking) => said?.id === b.id && (
    said.bad ? <FormError>{said.text}</FormError> : <div role="status"><Notice>{said.text}</Notice></div>
  );

  // Both buttons of a booking: large ones on a card, for the door.
  const buttons = (b: Booking) => {
    const size = asCards ? 'card' : 'sm';
    const whose = <span className="sr-only"> {b.member.name}</span>;
    return (
      <>
        {canCheckIn(b) && (
          <Button type="button" variant="helper" size={size} onClick={() => checkIn(b)} disabled={checkingIn === b.id} loading={checkingIn === b.id} className="flex-1">
            {checkingIn === b.id ? 'Checking in…' : 'Check in'}{whose}
          </Button>
        )}
        <Button type="button" variant="ghost" size={size} onClick={() => startEdit(b)} className={asCards ? 'flex-1' : 'bg-white/60'}>Edit{whose}</Button>
      </>
    );
  };

  // One booking's corrections. Side by side in the table; two to a row on a card.
  const editForm = (b: Booking) => (
    <>
      <div className={asCards ? 'grid grid-cols-2 gap-x-3' : 'flex flex-wrap items-end gap-x-4'}>
        <Field label="Status" className={asCards ? '' : 'w-[230px]'}>
          <Select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Paid</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REFUNDED">Cancelled – refunded</option>
          </Select>
        </Field>
        <Field label="Payment" className={asCards ? '' : 'w-[210px]'}>
          <Select value={edit.paymentMethod} onChange={(e) => setEdit({ ...edit, paymentMethod: e.target.value })}>
            <option value="">Online</option>
            {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </Select>
        </Field>
        <Field label="Amount ($)" className={asCards ? '' : 'w-[130px]'}>
          <Input type="number" inputMode="decimal" step="0.01" value={edit.paidAmount}
            onChange={(e) => setEdit({ ...edit, paidAmount: e.target.value })} />
        </Field>
        {!noCheckIn && (
          <Tick checked={edit.checkedIn} onChange={(e) => setEdit({ ...edit, checkedIn: e.target.checked })} label="Checked in" className="mb-4 min-h-[48px] self-end" />
        )}
        <div className="col-span-2 mb-4 flex gap-2.5">
          <Button type="button" onClick={() => saveBooking(b.id)} disabled={savingBooking} loading={savingBooking} className={asCards ? 'flex-1' : ''}>
            {savingBooking ? 'Saving…' : 'Save'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => { setEditingId(null); setSaid(null); }} className={asCards ? 'flex-1' : ''}>Cancel</Button>
        </div>
      </div>
      {/* Marking Paid here records that money changed hands, e.g.
          cash at the door. It does not charge a card, and
          Refunded does not send money back — both still happen
          in Stripe. */}
      <p className="leading-[1.45] text-ink-soft">Records what happened. It doesn&apos;t take or refund a payment in Stripe.</p>
      {stripePayment && (
        <p className="mt-1 leading-[1.45] text-ink-soft">
          {stripePayment.state === 'loading' && 'Looking up the payment in Stripe…'}
          {stripePayment.state === 'failed' && 'Couldn’t look up the payment in Stripe just now.'}
          {stripePayment.state === 'none' && stripePayment.reason}
          {stripePayment.state === 'found' && (
            <>
              {stripePayment.paidBy ? `Paid as part of ${stripePayment.paidBy}’s card payment: ` : 'Card payment in Stripe: '}
              <span className="break-all font-bold text-ink">{stripePayment.reference}</span>
              {' · '}
              <a href={stripePayment.url} target="_blank" rel="noopener noreferrer" className={linkClass}>View in Stripe</a>
            </>
          )}
        </p>
      )}
    </>
  );

  const clock = event && eventClock(event.startsAt, event.city?.name ?? '');
  const friendOf = (b: Booking) => b.bookedBy && <>Friend of {b.bookedBy.member.name}</>;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/admin/events/${eventId}`} className="!-mb-2.5">Back to event</BackLink>
      <TitleRow
        title="Event bookings"
        help={(
          <>
            {/* Which event: two may be on at once. */}
            {event && clock && <>#{event.number} · {eventLabel(event)}&nbsp;· <span className="whitespace-nowrap">{clock.date({ weekday: 'short', day: 'numeric', month: 'short' })}, {clock.time}</span>{clock.note && ` (${clock.note})`}<br /></>}
            {loaded && (
              <>
                <strong className="font-bold text-ink">{countOf(men, 'man', 'men')} · {countOf(women, 'woman', 'women')} booked{!noCheckIn && checkedInCount > 0 && ` · ${checkedInCount} checked in`}</strong>
                {unpaid > 0 && <> · {unpaid}&nbsp;unpaid ({unpaid === 1 ? 'it holds' : 'each holds'} its places for 10 minutes while its payment page is open)</>}
              </>
            )}
          </>
        )}
      />

      {!loaded ? (loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card> : <Loader label="Loading bookings…" />)
        : bookings.length === 0 ? (
          <NothingHere title="No bookings yet." action={event && event.status !== 'CANCELLED' && <ButtonLink href={`/admin/events/${eventId}/bookings/new`} size="card">Add a new booking</ButtonLink>} />
        ) : (
          <>
            <SearchInput low value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a name or number" aria-label="Find a name or number" className="-mb-2 w-full max-w-[420px]" />
            {q && shown.length === 0 && <p role="status" className="text-ink-soft">No booking matches “{find.trim()}”.</p>}

            {shown.length > 0 && (asCards ? (
              // A phone or a tablet: one card per booking, everything in view, big buttons.
              <ul className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-2">
                {shown.map((b) => (
                  <li key={b.id} className={`flex flex-col gap-3 rounded-admin border border-line p-4 text-ink-soft shadow-flat ${tone(b)}`}>
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 min-w-[40px] flex-none items-center justify-center rounded-full bg-lilac px-1.5 font-extrabold leading-none text-plum">{number(b)}</span>
                      <div className="min-w-0 flex-1 break-words leading-[1.4]">
                        <h2 className="text-title text-ink">{b.member.name}</h2>
                        <p className="flex flex-wrap gap-x-4">{gender(b)} · {calculateAge(new Date(b.member.dateOfBirth))}{mobile(b)}</p>
                        {b.bookedBy && <p>{friendOf(b)}</p>}
                      </div>
                    </div>
                    {statusDetails(b)}
                    <p className="flex leading-[1.4]">{email(b)}</p>
                    {message(b)}
                    {editingId === b.id
                      ? <div className="border-t border-line pt-4">{editForm(b)}</div>
                      : <div className="flex gap-2.5">{buttons(b)}</div>}
                  </li>
                ))}
              </ul>
            ) : (
              <TableCard>
                <table className="admin-table" aria-label="Bookings">
                  <thead>
                    <tr>
                      <th scope="col" className="w-[6%]">#</th>
                      <th scope="col" className="w-[26%]">Name and email</th>
                      <th scope="col" className="w-[12%]">Mobile</th>
                      <th scope="col" className="w-[8%]">Gender</th>
                      <th scope="col" className="w-[5%]">Age</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="w-[19%] text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((b) => (
                      <Fragment key={b.id}>
                        <tr className={tone(b)}>
                          <td>{number(b)}</td>
                          <th scope="row">
                            <span className="flex flex-col items-start gap-0.5 break-words">
                              <span className="font-bold text-ink">{b.member.name}</span>
                              {b.bookedBy && <span>{friendOf(b)}</span>}
                              {email(b)}
                            </span>
                          </th>
                          <td>{mobile(b)}</td>
                          <td>{gender(b)}</td>
                          <td>{calculateAge(new Date(b.member.dateOfBirth))}</td>
                          <td>{statusDetails(b)}</td>
                          <td><div className="flex flex-wrap justify-end gap-2.5">{editingId !== b.id && buttons(b)}</div></td>
                        </tr>
                        {(editingId === b.id || said?.id === b.id) && (
                          <tr className="bg-mist">
                            <td colSpan={7} className="!px-6 !py-5">
                              {editingId === b.id && editForm(b)}
                              {said?.id === b.id && <div className={editingId === b.id ? 'mt-3' : ''}>{message(b)}</div>}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </TableCard>
            ))}
          </>
        )}
    </div>
  );
}
