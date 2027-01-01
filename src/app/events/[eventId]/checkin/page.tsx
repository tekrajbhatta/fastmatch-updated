'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Icon, type IconName } from '@/components/Icon';
import Modal from '@/components/Modal';
import { Container, DetailRow, DonePage, FormCard, MessagePage, PageLoader, SplitLayout } from '@/components/site/layout';
import { FormError, Notice } from '@/components/site/form';
import { Button, ButtonLink, linkClass, wordButtonClass } from '@/components/site/button';
import EmailText from '@/components/site/EmailText';
import LoadFailed from '@/components/site/LoadFailed';
import { LOGIN_PHOTO } from '@/components/site/photos';
import { eventClock } from '@/lib/timezone';
import { rosterCountLabel, NO_MATCHES_MEMBER_MESSAGE, type RatingAudience, type Gender } from '@/lib/ratingAudience';
import { eventLabel } from '@/lib/eventLabel';
import { NETWORK_ERROR } from '@/lib/networkError';

interface Me { id: string; name: string; email: string; mobile: string; }
interface RosterEntry { badge: number; memberId: string; name: string; }
type Choice = 'NO' | 'FRIEND' | 'DATE';

/**
 * What they can choose for someone, with My Match History's icons and
 * colours: Date is red, Friend lime, Not interested grey. Once it's chosen, `box` is the
 * person's row and the answer in the pop-up, `dot` the round button there,
 * and `pill` and `mark` the word and its icon in the list.
 */
const CHOICES: { value: Choice; label: string; icon: IconName; box: string; dot: string; pill: string; mark?: string }[] = [
  { value: 'DATE', label: 'Date', icon: 'heart', box: 'border-match bg-blush', dot: 'border-match text-match', pill: 'bg-white text-ink', mark: 'text-match' },
  { value: 'FRIEND', label: 'Friend', icon: 'smile', box: 'border-lime-edge bg-lime-soft', dot: 'border-plum text-plum', pill: 'bg-lime text-plum' },
  { value: 'NO', label: 'Not interested', icon: 'close', box: 'border-field bg-ink/[.06]', dot: 'border-ink-soft text-ink-soft', pill: 'bg-white text-ink-soft' },
];

/** Where the member stands tonight (GET /api/events/:id/night). */
interface Night {
  event: { name: string; theme: string; startsAt: string; city: string; cancelled: boolean; ratingAudience: RatingAudience };
  /** The member's own gender: on an "Opposite gender only" night the list shows the other. */
  myGender: Gender;
  checkIn: 'not-yet' | 'open' | 'closed';
  opensAt: string;
  closesAt: string;
  booking: { checkedIn: boolean; badge: number } | null;
  choicesOpen: boolean;
  matchesCalculated: boolean;
  /** Checked in only after the admin worked out the results early: nothing to choose, no results. */
  checkedInAfterResults: boolean;
  myChoices: Record<string, Choice>;
}

// Why choices can't be sent, in the member's words.
const CLOSED_RESULTS = 'The matches for this event have been worked out, so choices can no longer be sent.';
const CLOSED_MIDNIGHT = 'Choices for this event closed at midnight.';
const CLOSED_LATE = 'You’re checked in. The matches for this event were worked out before you checked in, so choices can no longer be sent.';

/** Late arrivals appear on the list without anyone reloading. */
const REFRESH_EVERY_MS = 25_000;

// Choices not yet sent are kept in the browser, so a reload (or the phone
// locking) doesn't lose them. Best-effort: private browsing can refuse.
const draftKey = (eventId: string, memberId: string) => `fm-choices:${eventId}:${memberId}`;
function readDraft(key: string): Record<string, Choice> {
  try { return JSON.parse(localStorage.getItem(key) ?? '{}') ?? {}; } catch { return {}; }
}
function writeDraft(key: string, ratings: Record<string, Choice>) {
  try { localStorage.setItem(key, JSON.stringify(ratings)); } catch { /* not kept; no harm */ }
}
function clearDraft(key: string) {
  try { localStorage.removeItem(key); } catch { /* nothing to clear */ }
}

export default function CheckinPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [me, setMe] = useState<Me | null>(null);
  const [night, setNight] = useState<Night | null>(null);
  const [step, setStep] = useState<'loading' | 'confirm' | 'roster' | 'submitted' | 'closed'>('loading');
  // Tracked separately from `step`. Previously a logged-out visitor and a
  // still-loading page were the SAME 'loading' step, so the "Please log in"
  // message flashed at every member before their own details appeared.
  const [loaded, setLoaded] = useState(false);
  // The site couldn't be reached: not the same as being logged out.
  const [loadFailed, setLoadFailed] = useState(false);
  const [myBadge, setMyBadge] = useState<number | null>(null);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [ratings, setRatings] = useState<Record<string, Choice>>({});
  const [activePerson, setActivePerson] = useState<RosterEntry | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closedMessage, setClosedMessage] = useState<string | null>(null);
  // Checked in after the results were worked out: they have no results to look at.
  const [closedLate, setClosedLate] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  // Apart from `error`: the list refreshes by itself, and one that worked must
  // not clear "your matches could not be submitted" as if they had been.
  const [listFailed, setListFailed] = useState(false);
  const draft = useRef<string | null>(null);

  const loadRoster = useCallback(async () => {
    setRefreshing(true);
    const res = await fetch(`/api/events/${eventId}/checkin`).catch(() => null);
    setRefreshing(false);
    if (res?.ok) setRoster(await res.json());
    setListFailed(!res?.ok);
  }, [eventId]);

  // Choices already sent, plus any not yet sent from an earlier visit.
  const startRating = useCallback((member: Me, n: Night) => {
    draft.current = draftKey(eventId, member.id);
    setRatings({ ...n.myChoices, ...readDraft(draft.current) });
    setMyBadge(n.booking?.badge ?? null);
    loadRoster();
    setStep('roster');
  }, [eventId, loadRoster]);

  useEffect(() => {
    Promise.all([
      fetch('/api/auth/me').then((r) => r.json()),
      fetch(`/api/events/${eventId}/night`).then((r) => {
        if (r.status >= 500) throw new Error(`${r.status}`);
        return r.ok ? r.json() : null;
      }),
    ]).then(([meData, n]: [{ member?: Me | null }, Night | null]) => {
      const member = meData?.member ?? null;
      setMe(member);
      setNight(n);
      if (!member) return;
      if (n?.booking?.checkedIn) {
        // Back on the page later (a reload, the phone locked): straight to the list.
        if (!n.choicesOpen) {
          setClosedLate(n.checkedInAfterResults);
          setClosedMessage(n.checkedInAfterResults ? CLOSED_LATE : n.matchesCalculated ? CLOSED_RESULTS : CLOSED_MIDNIGHT);
          setStep('closed');
        } else startRating(member, n);
      } else setStep('confirm');
    }).catch(() => setLoadFailed(true)).finally(() => setLoaded(true));
  }, [eventId, startRating]);

  // Each step takes the last one's place like a page of its own: from the
  // top, not from as far down as the button they pressed.
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current !== step && shown.current !== 'loading') window.scrollTo({ top: 0 });
    shown.current = step;
  }, [step]);

  // Choices closed while the list was open (the admin worked out the results
  // early, or midnight passed): said straight away, rather than only when
  // "Submit matches" is pressed.
  const checkStillOpen = useCallback(async () => {
    const n: Night | null = await fetch(`/api/events/${eventId}/night`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!n || n.choicesOpen) return;
    setNight(n);
    setClosedLate(false);
    setClosedMessage(n.matchesCalculated ? CLOSED_RESULTS : CLOSED_MIDNIGHT);
    setStep('closed');
  }, [eventId]);

  // Late arrivals appear on their own.
  useEffect(() => {
    if (step !== 'roster') return;
    const timer = setInterval(() => { loadRoster(); checkStillOpen(); }, REFRESH_EVERY_MS);
    return () => clearInterval(timer);
  }, [step, loadRoster, checkStillOpen]);

  async function handleCheckIn() {
    setError(null);
    setCheckingIn(true);
    const res = await fetch(`/api/events/${eventId}/checkin`, { method: 'POST' }).catch(() => null);
    if (!res) { setCheckingIn(false); setError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    setCheckingIn(false);

    // The response used to be discarded unless it was ok, so a rejected
    // check-in left the button doing visibly nothing at all. The common
    // rejection is a 403 "No confirmed booking found for this event." — which
    // is exactly what happens if someone opens the venue QR while signed in
    // as a different account (an admin, say) than the one that booked.
    if (!res.ok) {
      setError(
        typeof data.error === 'string'
          ? data.error
          : 'We could not check you in. Please show this screen to the host.'
      );
      return;
    }

    if (!me || !night) return;
    // Results worked out early, before they checked in: nothing left to choose.
    const fresh: Night | null = await fetch(`/api/events/${eventId}/night`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (fresh && !fresh.choicesOpen) {
      setNight(fresh);
      setClosedLate(fresh.matchesCalculated);
      setClosedMessage(fresh.matchesCalculated ? CLOSED_LATE : CLOSED_MIDNIGHT);
      setStep('closed');
      return;
    }
    startRating(me, { ...(fresh ?? night), booking: { checkedIn: true, badge: data.badge } });
  }

  function selectRating(memberId: string, choice: Choice) {
    setRatings((r) => {
      const next = { ...r, [memberId]: choice };
      if (draft.current) writeDraft(draft.current, next);
      return next;
    });
  }

  async function handleSubmitMatches() {
    setError(null);
    setSubmitting(true);
    const payload = Object.entries(ratings).map(([ratedMemberId, choice]) => ({ ratedMemberId, choice }));
    const res = await fetch(`/api/events/${eventId}/ratings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ratings: payload }),
    }).catch(() => null);
    if (!res) { setSubmitting(false); setError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    setSubmitting(false);
    // Too late: choices have closed (midnight, or the results are in).
    if (res.status === 409 && data.closed) {
      setClosedMessage(typeof data.error === 'string' ? data.error : 'Choices for this event have closed.');
      setStep('closed');
      return;
    }
    // Same failure mode as check-in: silently doing nothing on the last screen
    // of the night would lose someone's ratings with no way to tell.
    if (!res.ok) {
      setError(typeof data.error === 'string' ? data.error : 'Your matches could not be submitted. Please try again.');
      return;
    }
    if (draft.current) clearDraft(draft.current);
    setStep('submitted');
  }

  if (!loaded) return <div className="flex-1 bg-mist"><Container><PageLoader /></Container></div>;

  if (loadFailed) {
    return (
      <MessagePage>
        <h1 className="sr-only">Check in</h1>
        <LoadFailed />
      </MessagePage>
    );
  }

  // Middleware keeps logged-out visitors off this route, so reaching here with
  // no member means an expired or rejected session. ?next= brings them back to
  // this exact check-in page after logging in — on the night of an event they
  // shouldn't have to find their way back.
  if (!me) {
    return (
      <DonePage title="Please log in to check in for the event.">
        <ButtonLink href={`/login?next=${encodeURIComponent(`/events/${eventId}/checkin`)}`} block>Log in</ButtonLink>
      </DonePage>
    );
  }

  const firstName = me.name.split(' ')[0];
  const thisEvent = night && eventLabel({ name: night.event.name, theme: { name: night.event.theme } });

  // Not open yet, closed, or the event was cancelled: say so, rather than a
  // check-in button (a cancelled event's check-in link used to offer one).
  const noMatchesNight = night?.event.ratingAudience === 'NO_MATCHES';
  if (step === 'confirm' && night && (night.checkIn !== 'open' || night.event.cancelled || noMatchesNight)) {
    const opens = eventClock(night.opensAt, night.event.city);
    return (
      <SplitLayout eyebrow={thisEvent} title={`Hi, ${firstName}`} photo={LOGIN_PHOTO}>
        <FormCard>
          <p className="text-[17px] font-bold leading-[1.45] text-ink">
            {night.event.cancelled
              ? 'This event was cancelled.'
              : noMatchesNight
                ? NO_MATCHES_MEMBER_MESSAGE
                : night.checkIn === 'not-yet'
                  ? (
                    <>
                      Check-in opens an hour before the event starts: <span className="whitespace-nowrap">{opens.date({ weekday: 'long', day: 'numeric', month: 'long' })},</span>{' '}
                      <span className="whitespace-nowrap">{opens.time}</span>{opens.note ? ` (${opens.note})` : ''}.
                    </>
                  )
                  : 'Check-in for this event has closed.'}
          </p>
          {night.checkIn === 'not-yet' && !night.event.cancelled && !noMatchesNight && (
            <p className="leading-[1.55] text-ink-soft">
              Come back to this page at the venue, or scan the QR code there, and you&apos;ll be able to check in and see who&apos;s here.
            </p>
          )}
          <ButtonLink href="/events" variant="secondary" block>See all events</ButtonLink>
        </FormCard>
      </SplitLayout>
    );
  }

  if (step === 'confirm') {
    return (
      <SplitLayout
        eyebrow={thisEvent}
        title={`Welcome, ${firstName}`}
        lead="Please confirm your details before you check in for the event."
        photo={LOGIN_PHOTO}
      >
        <FormCard>
          <dl className="-my-2.5 divide-y divide-line">
            <DetailRow label="Name" value={me.name} />
            <DetailRow label="Mobile" value={me.mobile} />
            <DetailRow label="Email" value={me.email} />
          </dl>
          {night?.matchesCalculated && (
            <Notice>The matches for this event have already been worked out, so choices can no longer be sent. You can still check in.</Notice>
          )}
          {error && (
            <FormError>
              <p>{error}</p>
              {error !== NETWORK_ERROR && (
                <p className="mt-1 font-normal leading-[1.45] text-ink-soft">
                  Checking in needs a confirmed booking on the account you&apos;re signed in as
                  (<EmailText>{me.email}</EmailText>). If that isn&apos;t you,{' '}
                  <Link href={`/login?next=${encodeURIComponent(`/events/${eventId}/checkin`)}`} className={linkClass}>
                    log in as the right member
                  </Link>.
                </p>
              )}
            </FormError>
          )}
          <Button type="button" onClick={handleCheckIn} disabled={checkingIn} loading={checkingIn} block>
            {checkingIn ? 'Checking in…' : 'Confirm & check in'}
          </Button>
        </FormCard>
      </SplitLayout>
    );
  }

  if (step === 'roster') {
    const others = roster.filter((r) => r.memberId !== me.id);
    return (
      <SplitLayout
        title="Choose your matches"
        lead="Tap a name once you've met them."
        stickyIntro
        intro={(
          <div className="flex flex-row-reverse items-center justify-end gap-4 rounded-panel bg-plum p-4 text-on-plum-soft shadow-ticket md:gap-6 md:p-6">
            <div className="flex min-w-0 flex-col gap-1 break-words">
              <p className="text-[19px] font-extrabold leading-[1.25] tracking-[-0.012em] text-white md:text-card">Your number for this event</p>
              {thisEvent && <p className="leading-[1.45]">{thisEvent}</p>}
            </div>
            <p className="flex h-[78px] min-w-[78px] flex-none items-center justify-center rounded-tile bg-lime px-2 text-[44px] font-extrabold leading-none tracking-[-0.035em] text-plum md:h-[90px] md:min-w-[90px] md:text-[52px]">{String(myBadge).padStart(2, '0')}</p>
          </div>
        )}
      >
        <FormCard>
          <div className="-mb-2.5 -mt-2 flex flex-wrap items-center gap-x-1">
            {/* "5 women checked in." on an "Opposite gender only" night: the
                list shows only the people this member can rate. */}
            <h2 className="text-title text-ink">
              {night?.event.ratingAudience === 'OPPOSITE_GENDER'
                ? rosterCountLabel('OPPOSITE_GENDER', night.myGender, others.length)
                : rosterCountLabel('EVERYONE', night?.myGender, roster.length)}
            </h2>
            {/* The list also refreshes on its own every 25 seconds. As wide
                as the longer word, so nothing moves then. */}
            <button type="button" onClick={() => { loadRoster(); checkStillOpen(); }} disabled={refreshing} className={`${wordButtonClass()} ml-auto min-w-[97px] justify-end !px-0`}>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          <ul className="flex flex-col gap-2.5">
            {others.map((person) => {
              const chosen = CHOICES.find((c) => c.value === ratings[person.memberId]);
              return (
                <li key={person.memberId}>
                  <button
                    type="button"
                    onClick={() => setActivePerson(person)}
                    className={`flex min-h-[64px] w-full items-center gap-2.5 rounded-field border-[1.5px] px-3 py-2.5 text-left transition-colors focus-ring ${chosen ? chosen.box : 'border-field bg-white hover:border-ink'}`}
                  >
                    <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-extrabold leading-none text-plum ${chosen ? 'bg-white' : 'bg-lilac'}`}>{String(person.badge).padStart(2, '0')}</span>
                    <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span className="min-w-0 break-words font-bold leading-[1.3] text-ink md:text-[17px]">{person.name}</span>
                      {chosen ? (
                        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-[7px] font-bold leading-none max-[339px]:px-2 ${chosen.pill}`}>
                          <Icon name={chosen.icon} size={16} strokeWidth={2.4} className={chosen.mark} />{chosen.label}
                        </span>
                      ) : <span className="font-bold leading-[1.3] text-violet">Tap to rate</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {listFailed && <FormError>Checked in, but the attendee list could not be loaded. Tap Refresh to try again.</FormError>}
          {error && <FormError>{error}</FormError>}
          <Button type="button" onClick={handleSubmitMatches} disabled={submitting} loading={submitting} block>
            {submitting ? 'Submitting…' : 'Submit matches'}
          </Button>
          {/* Gil's wording. */}
          <p className="-mt-1.5 leading-[1.55] text-ink-soft">
            Matches are automatically processed at midnight tonight. You&apos;ll get an email, and they&apos;ll also show on
            your <span className="whitespace-nowrap">&lsquo;My Match History&rsquo;</span> page. You can change your choices and submit again until midnight.
          </p>
        </FormCard>

        {activePerson && (
          <Modal title={activePerson.name} onClose={() => setActivePerson(null)}>
            {/* What each choice means, in Gil's words. */}
            <div className="leading-normal text-ink-soft">
              <p>Now you get to decide if you&apos;d like to meet with this person again.</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Click &lsquo;Date&rsquo; if you are really interested and see some potential.</li>
                <li>Click &lsquo;Friend&rsquo; if you just want to hang out as friends.</li>
                <li>Click &lsquo;Not interested&rsquo; if you are not interested at all.</li>
              </ul>
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              {CHOICES.map(({ value, label, box, dot }) => {
                const on = ratings[activePerson.memberId] === value;
                return (
                  // Drawn as a radio, but a button: it answers and closes the box.
                  <button
                    key={value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => { selectRating(activePerson.memberId, value); setActivePerson(null); }}
                    className={`flex min-h-[60px] w-full items-center gap-3.5 rounded-field border-[1.5px] px-[18px] text-left text-[18px] font-bold leading-[1.2] text-ink transition-colors focus-ring ${on ? box : 'border-field hover:border-ink'}`}
                  >
                    <span aria-hidden="true" className={`flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full border-2 bg-white ${on ? dot : 'border-field'}`}>
                      {on && <span className="h-3 w-3 rounded-full bg-current" />}
                    </span>
                    {label}
                  </button>
                );
              })}
            </div>
            {/* Tapped the wrong name: back out without choosing. */}
            <button type="button" onClick={() => setActivePerson(null)} className={`${wordButtonClass()} mt-3 w-full justify-center`}>Cancel</button>
          </Modal>
        )}
      </SplitLayout>
    );
  }

  if (step === 'submitted') {
    return (
      <DonePage
        title="Matches submitted"
        text={(
          <>
            {/* "My Match History page" on a line of its own, never split (Gil). */}
            <p>
              Matches are automatically processed at midnight tonight. You&apos;ll get an email, and they&apos;ll also show on your
              <br />
              <span className="whitespace-nowrap">&lsquo;My Match History&rsquo; page.</span>
            </p>
            {/* Gil's wording (7 Nov). HERE reopens this event's list with the
                choices just sent, to change and submit again: a full page load,
                so the list and choices are read afresh (and, once midnight or
                the results have closed choices, it says so instead). */}
            <p>
              You can still make changes to your matches before midnight by clicking{' '}
              <a href={`/events/${eventId}/checkin`} className={linkClass}>HERE</a>.
            </p>
          </>
        )}
      >
        <ButtonLink href="/matches" fullLoad block>Go to My Match History</ButtonLink>
      </DonePage>
    );
  }

  if (step === 'closed') {
    return (
      <DonePage
        title="Choices have closed"
        text={(
          <>
            {thisEvent && <p className="font-bold text-ink">{thisEvent}</p>}
            <p>{closedMessage}</p>
            {!closedLate && <p>Your results are on <span className="whitespace-nowrap">My Match History,</span> and in your email.</p>}
          </>
        )}
      >
        {closedLate
          ? <ButtonLink href="/events" block>See all events</ButtonLink>
          : <ButtonLink href="/matches" block>Go to My Match History</ButtonLink>}
      </DonePage>
    );
  }

  return null;
}
