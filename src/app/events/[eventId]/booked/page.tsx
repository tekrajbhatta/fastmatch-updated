'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { DonePage } from '@/components/site/layout';
import { Button, ButtonLink, linkClass } from '@/components/site/button';
import { reportBookingPurchase } from '@/lib/metaPixel';

/**
 * Where Stripe sends a member after paying (and where a free booking lands).
 * It used to say "You're booked in!" for any event, paid or not; now it reads
 * the member's booking first:
 *   - paid: "You're booked in!";
 *   - still unpaid: "Confirming your payment…" while Stripe's confirmation
 *     arrives (checking for about 30 seconds), then a clear "not confirmed
 *     yet" — the payment may still come through, so they aren't told to pay
 *     again;
 *   - refunded instead of booked (the event filled up after their 10-minute
 *     hold ran out, or was cancelled, as they paid): says so, and that their
 *     money is going back;
 *   - no booking (or a cancelled one): back to the event page.
 *
 * With friends: how many are booked in with them, and how many couldn't be
 * added (a friend who already has an account, and can't come, isn't booked:
 * their share is refunded and the member emailed). Only counts: nothing
 * about a friend's own account is shown.
 */
const CHECK_EVERY_MS = 2000;
const GIVE_UP_AFTER_MS = 30_000;

type State = 'loading' | 'confirmed' | 'waiting' | 'not-confirmed' | 'refunded';
interface Refunded { reason: 'full' | 'cancelled'; refunded: boolean }
/** Friends booked in with them, and how many they brought (from the address; null if not given). */
interface Friends { booked: number; brought: number | null }

/** How many friends they brought: the event page and Stripe's return address carry it. */
function friendsBrought(): number | null {
  const n = Number(new URLSearchParams(window.location.search).get('friends'));
  return Number.isInteger(n) && n > 0 && n <= 10 ? n : null;
}

export default function BookedPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const router = useRouter();
  const [state, setState] = useState<State>('loading');
  const [round, setRound] = useState(0); // "Check again" starts a new round
  const [refunded, setRefunded] = useState<Refunded | null>(null);
  const [friends, setFriends] = useState<Friends | null>(null);
  // No check-in or matches at this event (a day at the races, say).
  const [noMatches, setNoMatches] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    async function check() {
      // The payment page they've come back from, to tell if it was refunded.
      const session = new URLSearchParams(window.location.search).get('session_id');
      const r = await fetch(`/api/events/${eventId}/my-booking${session ? `?session=${encodeURIComponent(session)}` : ''}`).catch(() => null);
      const data = r?.ok ? await r.json().catch(() => null) : null;
      if (stopped) return;
      const status: string = data?.status ?? 'UNKNOWN';
      if (status === 'CONFIRMED') {
        setFriends({ booked: Math.max(0, Number(data?.friendsBooked) || 0), brought: friendsBrought() });
        setNoMatches(data?.noMatches === true);
        return setState('confirmed');
      }
      if (data?.refundedPayment) { setRefunded(data.refundedPayment); return setState('refunded'); }
      if (status === 'NONE' || status === 'CANCELLED' || status === 'REFUNDED') return router.replace(`/events/${eventId}`);
      if (Date.now() - started >= GIVE_UP_AFTER_MS) return setState('not-confirmed');
      setState('waiting');
      timer = setTimeout(check, CHECK_EVERY_MS);
    }
    check();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
  }, [eventId, router, round]);

  // Confirmed: the Meta Pixel's Purchase (CompleteRegistration if free), sent once per booking (src/lib/metaPixel.ts).
  const purchaseReported = useRef(false);
  useEffect(() => {
    if (state !== 'confirmed' || purchaseReported.current) return;
    purchaseReported.current = true;
    reportBookingPurchase(eventId).catch(() => {});
  }, [state, eventId]);

  // The panel stays where it is from one state to the next: only what it says changes.
  if (state === 'loading') return <DonePage busy title="Checking your booking…" />;

  const eventHref = `/events/${eventId}`;
  const backToEvent = <a href={eventHref} className={`${linkClass} self-center text-base`}>Back to event</a>;

  if (state === 'waiting') {
    return (
      <DonePage busy title="Confirming your payment…" text="This usually takes a few seconds. Please keep this page open.">
        {backToEvent}
      </DonePage>
    );
  }

  if (state === 'confirmed') {
    return (
      <DonePage
        title="You're booked in!"
        text={(
          <>
            <p>
              A confirmation email is on its way.{' '}
              {noMatches
                ? 'See you at the event!'
                : <>On the day of the event, check in from an hour before the start: open the <span className="whitespace-nowrap">check-in link</span> in that email, or scan the QR code at the venue.</>}
            </p>
            {friends && <FriendsNote {...friends} />}
          </>
        )}
      >
        <ButtonLink href={eventHref} fullLoad block>Back to event</ButtonLink>
      </DonePage>
    );
  }

  if (state === 'refunded' && refunded) {
    return (
      <DonePage
        problem
        title={refunded.reason === 'full' ? 'Sorry, this event filled up' : 'This event has been cancelled'}
        text={(
          <>
            {refunded.reason === 'full'
              ? 'Someone else took the last place while you were paying, so you haven’t been booked in.'
              : 'It was cancelled as you were paying, so you haven’t been booked in.'}{' '}
            {refunded.refunded
              ? 'Your payment has been refunded to your card: depending on your bank, it can take 5 to 10 business days to show.'
              : 'Your payment will be refunded to your card in full.'}{' '}
            We&apos;ve emailed you the details.
          </>
        )}
      >
        <ButtonLink href="/events" block>See all events</ButtonLink>
        {backToEvent}
      </DonePage>
    );
  }

  return (
    <DonePage
      problem
      title="Your payment isn't confirmed yet"
      text={(
        <>
          If you completed the payment, please don&apos;t pay again: we&apos;ll email your confirmation as soon as it comes
          through. If you didn&apos;t finish paying, you can book again from the event page. Questions? Email{' '}
          <a href="mailto:gil@fastmatch.com.au" className={linkClass}>gil@fastmatch.com.au</a>.
        </>
      )}
    >
      <Button type="button" onClick={() => { setState('waiting'); setRound((n) => n + 1); }} block>Check again</Button>
      {backToEvent}
    </DonePage>
  );
}

/**
 * "Your 2 friends are booked in with you too." and, when some of those they
 * brought aren't, "We couldn't add one of the friends you brought to this
 * booking: we've emailed you the details." The same words whatever the
 * reason, as in that email.
 */
function FriendsNote({ booked, brought }: Friends) {
  const notAdded = brought != null ? Math.max(0, brought - booked) : 0;
  if (booked === 0 && notAdded === 0) return null;
  return (
    <p>
      {booked > 0 && bookedWho(booked, notAdded > 0)}
      {booked > 0 && notAdded > 0 && ' '}
      {notAdded > 0 && `We couldn’t add ${notAddedWho(notAdded, brought!)} to this booking: we’ve emailed you the details.`}
    </p>
  );
}

/** "Your 2 friends are booked in with you too.", or "One of your friends…" when not all of them are. */
function bookedWho(booked: number, someNotAdded: boolean): string {
  if (someNotAdded) return booked === 1 ? 'One of your friends is booked in with you too.' : `${booked} of your friends are booked in with you too.`;
  return booked === 1 ? 'Your friend is booked in with you too.' : `Your ${booked} friends are booked in with you too.`;
}

/** "your friend", "your friends", "one of the friends you brought", "2 of the friends you brought". */
function notAddedWho(notAdded: number, brought: number): string {
  if (notAdded === brought) return brought === 1 ? 'your friend' : 'your friends';
  return notAdded === 1 ? 'one of the friends you brought' : `${notAdded} of the friends you brought`;
}
