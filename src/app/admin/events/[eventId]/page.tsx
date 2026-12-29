'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Icon, type IconName } from '@/components/Icon';
import { Card, Button, Loader, BackLink } from '@/components/ui';
import { Seats, VisibilityPill } from '@/components/admin/eventLook';
import { ButtonLink } from '@/components/site/button';
import DateTile from '@/components/site/DateTile';
import { FormError, Notice } from '@/components/site/form';
import { DonePage } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import { venueLine } from '@/lib/venue';
import { eventClock, timeZoneForCity } from '@/lib/timezone';
import { eventDateParts } from '@/lib/eventDisplay';
import { NETWORK_ERROR } from '@/lib/networkError';
import { Spinner } from '@/components/Spinner';
import { formatPrice } from '@/lib/price';
import { eventLabel } from '@/lib/eventLabel';
import { blastEventDetails } from '@/lib/campaigns/blastFill';
import { eventPath } from '@/lib/eventUrl';
import CancelSummary, { type CancelResult } from '@/components/CancelSummary';
import { countOf } from '@/lib/plural';
import { resultsState, RESULTS_SENT_MESSAGE, RESULTS_NOT_ALL_EMAILED_MESSAGE } from '@/lib/eventResults';
import { NO_MATCHES_ADMIN_NOTE } from '@/lib/ratingAudience';
import { useStaff } from '@/components/StaffContext';

interface EventDetail {
  id: string; number: number; draft: boolean; visibility: string; name: string; venue: { name: string; address: string | null; phone: string | null; websiteUrl: string | null }; startsAt: string; cost: string;
  theme: { name: string }; city: { name: string };
  status: string;
  // NO_MATCHES: no check-in or matches (src/lib/ratingAudience.ts).
  ratingAudience: string;
  // What the price includes, for "Create blast" ("Cost: $49 · inc one drink").
  offering?: string;
  ageMin: number; ageMax: number; maxMen: number; maxWomen: number;
  // Paid places taken.
  menBooked: number; womenBooked: number;
  // Every booking, any status (from /api/admin/events).
  _count: { bookings: number };
}

export default function AdminEventDetailPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const router = useRouter();
  // A franchisee's event page leaves out Gil's parts: blasts (they tell Gil
  // what to send) and matches (worked out by themselves, Gil's answer 3).
  const { isAdmin } = useStaff();
  const [event, setEvent] = useState<EventDetail | null>(null);
  // Not there (or not in a franchisee's locations), or the site couldn't be
  // reached: both used to say "Loading event…" for good.
  const [missing, setMissing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeResult, setCloseResult] = useState<{ matchesCreated?: number; alreadyCalculated?: boolean; emailsSent?: number; emailFailures?: string[] } | null>(null);
  const [closeError, setCloseError] = useState<string | null>(null);
  // Where the results stand, and the "are you sure?" step before working them
  // out early: one tap used to lock in incomplete results with no trace.
  const [closeStatus, setCloseStatus] = useState<{ checkedIn: number; submitted: number; matchesCalculated: boolean; matchesCalculatedAt: string | null; matchEmailsSent: boolean; emailed: number; notEmailed: number; closeBlocked: string | null } | null>(null);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [duplicating, setDuplicating] = useState(false);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  // "Cancel event": what it would do (asked first), then what it did.
  const [cancelPreview, setCancelPreview] = useState<{ blocked: string | null; finishing: boolean; attendees: number; onlinePayments: number; onlineTotal: number; byHand: number; unpaidPages: number } | null>(null);
  // Cancelled, but the cancellation stopped part-way: this many people are
  // still booked, unrefunded and untold ("Finish cancelling").
  const [unfinished, setUnfinished] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const [cancelResult, setCancelResult] = useState<CancelResult | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  function loadEvent() {
    // Just this event (it used to load them all to find it).
    fetch(`/api/admin/events/${eventId}`).then(async (r) => {
      if (r.status === 404) { setMissing(true); return; }
      if (!r.ok) throw new Error(`${r.status}`);
      setEvent(await r.json());
    }).catch(() => setLoadFailed(true));
  }

  useEffect(() => {
    loadEvent();
    loadCloseStatus();
  }, [eventId]);

  // A cancelled event with people still booked: its cancellation didn't finish.
  useEffect(() => {
    if (event?.status !== 'CANCELLED') { setUnfinished(0); return; }
    fetch(`/api/admin/events/${eventId}/cancel`).then((r) => (r.ok ? r.json() : null))
      .then((p) => setUnfinished(p && !p.blocked ? p.attendees : 0)).catch(() => {});
  }, [event?.status, eventId, cancelResult]);

  function loadCloseStatus() {
    return fetch(`/api/admin/events/${eventId}/close`).then((r) => (r.ok ? r.json() : null)).then(setCloseStatus).catch(() => {});
  }

  async function askToClose() {
    setCloseError(null);
    await loadCloseStatus(); // the latest count of who's sent choices
    setConfirmingClose(true);
  }

  function createBlastForEvent() {
    if (!event) return;
    // This is the actual fix for "creating a blast means retyping the same
    // info" — carries the event's real details through as query params so
    // the blast form can pre-fill itself, including a booking link that
    // points at this specific event, not a generic events page.
    const params = new URLSearchParams({
      // Type and name, the type left out if the name already says it (as the
      // blast form's "Book Now goes to" fills it in).
      subject: eventLabel(event),
      heading: event.theme.name,
      // When, where and the price (also what "Book Now goes to" fills in).
      eventDetails: blastEventDetails(event),
      bookingLink: `${window.location.origin}${eventPath(event)}`,
      // Only for the blast form's "← Back to event" link.
      fromEvent: event.id,
    });
    router.push(`/admin/blasts/new?${params.toString()}`);
  }

  // Copies the event and drops the admin straight into editing the copy —
  // almost always it's only the date that needs changing.
  async function handleDuplicate() {
    setDuplicating(true);
    setDuplicateError(null);
    const res = await fetch(`/api/admin/events/${eventId}/duplicate`, { method: 'POST' }).catch(() => null);
    if (!res) { setDuplicating(false); setDuplicateError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setDuplicating(false);
      setDuplicateError(typeof data.error === 'string' ? data.error : 'Could not duplicate this event.');
      return;
    }
    router.push(`/admin/events/${data.id}/edit?copiedFrom=${data.copiedFrom}`);
  }

  async function handleDelete() {
    setDeleting(true);
    setDeleteError(null);
    const res = await fetch(`/api/admin/events/${eventId}`, { method: 'DELETE' }).catch(() => null);
    if (!res) { setDeleting(false); setDeleteError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    setDeleting(false);
    if (!res.ok) { setDeleteError(typeof data.error === 'string' ? data.error : 'Could not delete this event.'); return; }
    router.push('/admin/events');
  }

  async function askToCancel() {
    setCancelError(null);
    const res = await fetch(`/api/admin/events/${eventId}/cancel`).catch(() => null);
    if (!res) { setCancelError(NETWORK_ERROR); return; }
    if (!res.ok) { setCancelError('Could not check the bookings. Please try again.'); return; }
    setCancelPreview(await res.json());
  }

  async function handleCancel() {
    setCancelling(true);
    setCancelError(null);
    const res = await fetch(`/api/admin/events/${eventId}/cancel`, { method: 'POST' }).catch(() => null);
    if (!res) { setCancelling(false); setCancelError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    setCancelling(false);
    if (!res.ok) { setCancelError(typeof data.error === 'string' ? data.error : 'Could not cancel the event.'); return; }
    setCancelPreview(null);
    setCancelResult(data);
    loadEvent();
  }

  async function handleCloseEventNow() {
    setClosing(true);
    setCloseError(null);
    const res = await fetch(`/api/admin/events/${eventId}/close`, { method: 'POST' }).catch(() => null);
    if (!res) { setClosing(false); setCloseError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    setClosing(false);
    setConfirmingClose(false);
    if (!res.ok) { setCloseError(data.error ?? 'Could not close the event.'); return; }
    setCloseResult(data);
    loadCloseStatus();
  }

  if (!event && missing) {
    return (
      <DonePage inside problem title="We couldn't find that event" text="It may have been deleted.">
        <ButtonLink href="/admin/events" block>Back to events</ButtonLink>
      </DonePage>
    );
  }
  if (!event) return loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card> : <Loader label="Loading event…" />;
  // No check-in or matches (a day at the races, say).
  const noMatchesEvent = event.ratingAudience === 'NO_MATCHES';
  const clock = eventClock(event.startsAt, event.city.name);
  const cancelled = event.status === 'CANCELLED';

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/admin/events" className="!-mb-2.5">Back to events</BackLink>
      {cancelled && (
        <Notice tone="bad"><p className="font-bold">This event was cancelled. It isn&apos;t on the site and can&apos;t be booked.</p></Notice>
      )}
      {/* Results worked out: said at the top (Gil, 7 Nov), not only in the
          "Close event" part further down, by the same rule as the dashboard
          and the events list. Who hasn't been emailed is in that part, with
          "Send them now". */}
      {closeStatus && resultsState(closeStatus) === 'sent' && <Notice tone="good"><p className="font-bold">{RESULTS_SENT_MESSAGE}</p></Notice>}
      {closeStatus && resultsState(closeStatus) === 'not-all-emailed' && (
        <Notice tone="warn"><p className="font-bold">{RESULTS_NOT_ALL_EMAILED_MESSAGE} See &ldquo;Close event &amp; calculate matches&rdquo; below.</p></Notice>
      )}
      {/* A day at the races, say: "On the night" is left out below. */}
      {noMatchesEvent && <Notice>{NO_MATCHES_ADMIN_NOTE}</Notice>}

      <div className="flex flex-wrap items-center gap-x-10 gap-y-[22px] rounded-card border border-line bg-white p-5 shadow-card sm:px-[30px] sm:py-[26px]">
        <div className="flex min-w-0 flex-[2_1_560px] items-center gap-4 sm:gap-[22px]">
          <DateTile {...eventDateParts(event.startsAt, event.city.name)} large />
          <div className="flex min-w-0 flex-col gap-1.5 break-words">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
              <h1 className="min-w-0 text-h1-admin text-balance text-ink max-sm:text-[30px]">{event.name}</h1>
              <VisibilityPill event={event} />
            </div>
            <p className="text-[17px] leading-normal text-ink-soft">
              {event.theme.name}&nbsp;· {venueLine(event.venue)}&nbsp;· <span className="sr-only">{clock.date({ weekday: 'long', day: 'numeric', month: 'long' })}, </span>
              <span className="whitespace-nowrap">{clock.time}</span>{clock.note && ` (${clock.note})`}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 flex-[1_1_400px] flex-wrap gap-x-7 gap-y-4">
          <Seats label="Men booked" booked={event.menBooked} max={event.maxMen} />
          <Seats label="Women booked" booked={event.womenBooked} max={event.maxWomen} />
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] items-start gap-6">
        <Section title="Bookings">
          <Item icon="users" title="View bookings" href={`/admin/events/${event.id}/bookings`}>{noMatchesEvent ? 'Attendee list and payments' : 'Attendee list, payments, check-ins'}</Item>
          {/* A cancelled event can't be booked into: everyone on it has been told. */}
          {!cancelled && (
            <>
              <Item icon="plus" title="Add a new booking" href={`/admin/events/${event.id}/bookings/new`}>Book one or more registered members into this event</Item>
              <Item icon="user" title="Add a new member" href={`/admin/events/${event.id}/members/new`}>Register someone new and book them into this event</Item>
            </>
          )}
        </Section>

        <Section title="Event and promotion">
          <Item icon="edit" title="Edit event" href={`/admin/events/${event.id}/edit`} />
          <Item icon="copy" title={duplicating ? 'Duplicating…' : 'Duplicate event'} onClick={handleDuplicate} busy={duplicating} below={duplicateError && <FormError>{duplicateError}</FormError>}>
            Makes a copy with the same details, then opens it for editing
          </Item>
          {isAdmin && <Item icon="send" title="Create blast for this event" onClick={createBlastForEvent}>Auto-fills subject, details, and booking link, so there&apos;s nothing to retype</Item>}
          {/* This event's ads, and the others to use for it (src/app/admin/social-ads/page.tsx). */}
          <Item icon="image" title="Social Ads" href={`/admin/social-ads?event=${event.id}`}>
            Make a picture for Eventbrite, Facebook, Meetup or Instagram with this event&apos;s details filled in, or reuse an ad you&apos;ve saved
          </Item>
        </Section>

        {!noMatchesEvent && (
          <Section title="On the night">
            <Item icon="qr-code" title="Printable check-in QR code" href={`/admin/events/${event.id}/checkin-qr`}>Display or print at the venue for attendees to scan when they check in</Item>
            {isAdmin && <Item icon="heart" title="Matches and choices" href={`/admin/events/${event.id}/matches`}>Who matched with whom, and everyone&apos;s Date, Friend and No choices</Item>}
            <Item icon="timer" title="Close event & calculate matches" below={(
              <>
                {closeStatus?.matchesCalculated && !closeResult ? (
                  <>
                    <p className="font-bold text-moss">
                      Calculated on{' '}
                      {closeStatus.matchesCalculatedAt
                        // On the event city's clock, as "Worked out" on Matches and choices.
                        ? new Date(closeStatus.matchesCalculatedAt).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: timeZoneForCity(event.city.name) })
                        : 'an earlier date'}
                      {' '}· {closeStatus.emailed} {closeStatus.emailed === 1 ? 'person' : 'people'} emailed their results.
                    </p>
                    {closeStatus.notEmailed > 0 && (
                      <Notice tone="warn" className="flex flex-col items-start gap-3">
                        <p>
                          {closeStatus.notEmailed === 1 ? '1 person hasn’t' : `${closeStatus.notEmailed} people haven’t`} been emailed their results yet.
                          The site tries again on its next results run, or you can send them now.
                        </p>
                        <Button type="button" onClick={handleCloseEventNow} disabled={closing} loading={closing}>{closing ? 'Sending…' : 'Send them now'}</Button>
                      </Notice>
                    )}
                  </>
                ) : closeStatus?.closeBlocked && !closeResult ? (
                  <Notice>{closeStatus.closeBlocked}</Notice>
                ) : confirmingClose && !closeResult ? (
                  <Notice tone="warn" className="flex flex-col items-start gap-3">
                    <p>
                      <strong>{closeStatus?.submitted ?? 0} of {closeStatus?.checkedIn ?? 0}</strong> people checked in have sent their choices so far.
                      Anyone who hasn&apos;t won&apos;t count: choices close as soon as the results are worked out, and they can&apos;t be worked out again.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <Button type="button" onClick={handleCloseEventNow} disabled={closing} loading={closing}>{closing ? 'Calculating matches…' : 'Work out results now'}</Button>
                      <Button type="button" variant="ghost" onClick={() => setConfirmingClose(false)} disabled={closing}>Not yet</Button>
                    </div>
                  </Notice>
                ) : closeResult ? (
                  <>
                    <p className="font-bold text-moss">
                      {closeResult.alreadyCalculated
                        ? `Done. ${closeResult.emailsSent ?? 0} more result email${closeResult.emailsSent === 1 ? '' : 's'} sent.`
                        : `Done. ${countOf(closeResult.matchesCreated ?? 0, 'match', 'matches')} created, ${countOf(closeResult.emailsSent ?? 0, 'result email', 'result emails')} sent.`}
                    </p>
                    {!!closeResult.emailFailures?.length && (
                      <FormError>{closeResult.emailFailures.length} couldn&apos;t be emailed: {closeResult.emailFailures.join(', ')}. Their matches are on My Match History.</FormError>
                    )}
                  </>
                ) : (
                  <Button type="button" onClick={askToClose} variant="ghost" className="self-start">Close event now &amp; calculate early</Button>
                )}
                {closeError && <FormError>{closeError}</FormError>}
              </>
            )}>
              Results are worked out automatically after midnight (the event city&apos;s time), when choices close. Use this only to run them early, on the night.
            </Item>
          </Section>
        )}
      </div>

      {/* Cancelling is its own action (Gil, Q3): hiding the event (Edit event,
          "Visible to the public") only hides it. */}
      {(!cancelled || cancelResult || unfinished > 0) && (
        <Ending
          title={cancelled && !cancelResult ? 'Finish cancelling' : 'Cancel event'}
          button={!cancelResult && !cancelPreview && <Button type="button" variant="danger" onClick={askToCancel}>{cancelled ? 'Finish cancelling' : 'Cancel event'}</Button>}
          below={(
            <>
              {cancelResult && <CancelSummary result={cancelResult} />}
              {cancelPreview && !cancelResult && (
                cancelPreview.blocked ? <FormError>{cancelPreview.blocked}</FormError> : (
                  <Notice tone="bad" className="flex flex-col gap-3">
                    <p className="font-bold">{cancelPreview.finishing ? 'Finish cancelling this event?' : 'Cancel this event? This can\u2019t be undone.'}</p>
                    <ul className="list-outside list-disc space-y-1 pl-5">
                      <li>
                        {cancelPreview.attendees === 0
                          ? 'Nobody is booked, so nobody needs telling.'
                          : `${cancelPreview.attendees === 1 ? '1 person is' : `${cancelPreview.attendees} people are`} booked: each is emailed and texted that it's cancelled, and their booking is marked cancelled.`}
                      </li>
                      {cancelPreview.onlinePayments > 0 && (
                        <li>{cancelPreview.onlinePayments} paid online: refunded in full to their card automatically ({formatPrice(cancelPreview.onlineTotal)}).</li>
                      )}
                      {cancelPreview.byHand > 0 && (
                        <li>{cancelPreview.byHand} paid another way (cash, card at the desk, at the door): not refunded automatically, so refund them yourself.</li>
                      )}
                      {cancelPreview.unpaidPages > 0 && <li>{cancelPreview.unpaidPages} unpaid payment page{cancelPreview.unpaidPages === 1 ? ' is' : 's are'} closed.</li>}
                    </ul>
                    <div className="flex flex-wrap gap-2.5">
                      <Button type="button" variant="danger" onClick={handleCancel} disabled={cancelling} loading={cancelling}>{cancelling ? 'Cancelling…' : cancelPreview.finishing ? 'Yes, finish cancelling' : 'Yes, cancel and refund'}</Button>
                      <Button type="button" variant="ghost" onClick={() => setCancelPreview(null)} disabled={cancelling}>Keep it</Button>
                    </div>
                  </Notice>
                )
              )}
              {cancelError && <FormError>{cancelError}</FormError>}
            </>
          )}
        >
          {!cancelResult && (cancelled ? (
            <>
              This event was cancelled, but the cancellation stopped part-way: {unfinished === 1 ? '1 person is' : `${unfinished} people are`} still
              booked, not yet told or refunded. Finishing it deals with them as it would have.
            </>
          ) : (
            <>
              Tells everyone booked by email and text, and refunds what they paid online. To only take it off the site, untick
              &ldquo;Visible to the public&rdquo; in Edit event instead.
            </>
          ))}
        </Ending>
      )}

      {/* Only for an event nobody has booked (a duplicate made by mistake, say):
          one with bookings is never deleted. */}
      {event._count.bookings === 0 && (
        <Ending
          title="Delete event"
          button={confirmingDelete ? (
            <div className="flex flex-wrap gap-2.5">
              <Button type="button" variant="danger" onClick={handleDelete} disabled={deleting} loading={deleting}>{deleting ? 'Deleting…' : 'Yes, delete it'}</Button>
              <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)} disabled={deleting}>Keep it</Button>
            </div>
          ) : <Button type="button" variant="danger" onClick={() => setConfirmingDelete(true)}>Delete event</Button>}
          below={deleteError && <FormError>{deleteError}</FormError>}
        >
          Nobody has booked it, so it can be removed completely. This can&apos;t be undone.
        </Ending>
      )}

      {/* Again at the end of the page on a phone: the one at the top is a long scroll away. */}
      <Button type="button" variant="ghost" onClick={() => router.push('/admin/events')} className="w-full md:hidden">Back to events</Button>
    </div>
  );
}

/** A card of things to do with the event. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-admin border border-line bg-white shadow-flat">
      <h2 className="px-5 pb-4 pt-5 text-h2-admin text-ink">{title}</h2>
      <ul>{children}</ul>
    </section>
  );
}

/** One of them: a link, a button, or neither, with what goes under its words (`below`: a question, a result, an error). */
function Item({ icon, title, href, onClick, busy = false, children, below }: {
  icon: IconName; title: string; href?: string; onClick?: () => void; busy?: boolean; children?: ReactNode; below?: ReactNode;
}) {
  const open = !!href || !!onClick;
  const inside = (
    <>
      <span aria-hidden="true" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-lilac text-violet">{busy ? <Spinner className="h-5 w-5" /> : <Icon name={icon} size={22} strokeWidth={1.9} />}</span>
      <span className="flex min-h-[44px] min-w-0 flex-1 flex-col justify-center gap-[3px]">
        <span className="text-[17px] font-bold leading-[1.35] text-ink">{title}</span>
        {children && <span className="leading-[1.45] text-ink-soft">{children}</span>}
      </span>
      {open && <Icon name="chevron-right" size={20} strokeWidth={2.2} className="mt-3 text-violet" />}
    </>
  );
  // The ring sits inside the row: the card cuts off what's outside it.
  const row = `flex w-full items-start gap-3.5 px-5 py-4 text-left ${open ? 'transition-colors hover:bg-mist focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-violet disabled:cursor-wait' : ''}`;
  return (
    <li className="border-t border-line">
      {href ? <Link href={href} className={row}>{inside}</Link> : onClick ? <button type="button" onClick={onClick} disabled={busy} className={row}>{inside}</button> : <div className={row}>{inside}</div>}
      {below && <div className="flex flex-col gap-3 px-5 pb-5 leading-[1.45] sm:pl-[78px]">{below}</div>}
    </li>
  );
}

/** Cancelling and deleting: apart from the rest, with a red edge. */
function Ending({ title, button, children, below }: { title: string; button: ReactNode; children?: ReactNode; below?: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-admin border border-error/[.35] bg-white px-5 py-[22px] shadow-flat sm:px-[26px]">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-1">
          <h2 className="text-h2-admin text-ink">{title}</h2>
          {children && <p className="leading-[1.55] text-ink-soft">{children}</p>}
        </div>
        {button}
      </div>
      {below}
    </section>
  );
}
