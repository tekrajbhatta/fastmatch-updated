'use client';

import { useState, useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BottomBar, Card, Container, DetailRow, MessagePage, PageLoader } from '@/components/site/layout';
import { Field, FieldError, FormError, FormSuccess, Notice, SelectInput, TextInput } from '@/components/site/form';
import { Button, ButtonLink, linkClass } from '@/components/site/button';
import EventDetails, { VisitorNotes } from '@/components/site/EventDetails';
import LoadFailed from '@/components/site/LoadFailed';
import ZoneNote from '@/components/site/ZoneNote';
import { Icon } from '@/components/Icon';
import { agesText, eventDateParts, suburbOf } from '@/lib/eventDisplay';
import { priceBooking, GROUP_DISCOUNT_PER_FRIEND, MAX_FRIENDS_PER_GENDER, type CouponType } from '@/lib/bookingPrice';
import { validateFriends, type FriendFieldError, type FriendGender } from '@/lib/friendBooking';
import { unfinishedSteps, type SetupStep } from '@/lib/accountSetup';
import SetupSteps from '@/components/site/SetupSteps';
import CheckInAction from '@/components/site/CheckInAction';
import { checkInState, checkInWindow } from '@/lib/eventNight';
import { eventPrice, formatPrice } from '@/lib/price';
import { calculateAge } from '@/lib/age';
import { NETWORK_ERROR } from '@/lib/networkError';
import { whenShown } from '@/lib/pageShown';

interface EventDetail {
  id: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  venue: { name: string; address: string | null; logoUrl: string | null; imageUrl: string | null; description: string | null };
  startsAt: string;
  ageMin: number;
  ageMax: number;
  cost: string;
  // Every place taken (worked out by the server; the counts stay private).
  soldOut: boolean;
  /** Every place for the signed-in member's gender is taken. */
  fullForYou: boolean;
  /** Whether it can be booked, and if not why (src/lib/eventAvailability.ts). */
  availability: 'open' | 'finished' | 'cancelled' | 'not-open';
  alreadyBooked: boolean;
  /** Booked and already checked in tonight. */
  checkedIn: boolean;
  /** No check-in or matches at this event: no Check in button. */
  noMatches: boolean;
  /** What the price includes ("inc one drink"), or null. */
  offering: string | null;
  fastmatchDiscounts: boolean;
  groupDiscounts: boolean;
  theme: { name: string };
  city: { name: string };
}
interface Me {
  name: string; email: string; mobile: string; dateOfBirth: string; gender: FriendGender;
  emailVerified: boolean; mobileVerified: boolean; agreedTerms: boolean;
}
interface FriendForm { name: string; mobile: string; email: string; dateOfBirth: string }
interface Coupon { code: string; type: CouponType; amount: number | null; alreadyUsed: boolean }

const blankFriend = (): FriendForm => ({ name: '', mobile: '', email: '', dateOfBirth: '' });
// Latest date a date picker should offer: nobody is born in the future.
const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * `preview` is the event's details made on the server for a logged-out
 * visitor (page.tsx), shown until this page has loaded the event: search
 * engines used to read only "Loading event…" here. `eventId` is the event's
 * id, whatever the address; `path` is this page's address (src/lib/eventUrl.ts).
 * `evenPlaces` and `more` ("More events near your age") come from the server too.
 */
export default function EventPage({ eventId, path, preview, evenPlaces = false, more }: {
  eventId: string; path: string; preview?: ReactNode; evenPlaces?: boolean; more?: ReactNode;
}) {
  const router = useRouter();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // "Book" in the members' events table links to #book: scrolled to once
  // the event has loaded (on arrival only the loader exists, so the
  // browser's own jump to it lands nowhere, at the top on a phone).
  const scrolledToBook = useRef(false);
  // undefined until /api/auth/me answers; null when logged out.
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  // A booking refused for an unfinished account: what's missing, to link to.
  const [errorSteps, setErrorSteps] = useState<SetupStep[]>([]);
  const [booking, setBooking] = useState(false);

  const [discountCode, setDiscountCode] = useState('');
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);

  // Friends are kept per gender so changing one count never wipes what was
  // typed for the other; they're flattened men-first for checks and the API.
  const [males, setMales] = useState<FriendForm[]>([]);
  const [females, setFemales] = useState<FriendForm[]>([]);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FriendFieldError[]>([]);

  useEffect(() => {
    fetch(`/api/events/${eventId}`).then(async (r) => {
      if (r.status === 404) { setNotFound(true); return; }
      if (!r.ok) throw new Error(`${r.status}`);
      setEvent(await r.json());
    }).catch(() => setLoadFailed(true));
    // Public endpoint — { member: null } when logged out.
    fetch('/api/auth/me').then((r) => r.json()).then((d) => setMe(d?.member ?? null)).catch(() => setMe(null));
    // A code typed in before logging in or signing up comes back in the
    // address (see handleBook), so it isn't lost on the way.
    const code = new URLSearchParams(window.location.search).get('code');
    if (code) setDiscountCode(code.trim().toUpperCase().slice(0, 50));
  }, [eventId]);

  // A logged-in member opening this page is counted, once per page opened, for
  // the admin (src/lib/eventViews.ts). Only from here, in the browser: a link
  // prefetch never runs this, and a page opened ahead of time waits until it's
  // really shown. The server leaves out Gil and franchisees.
  const viewCounted = useRef<string | null>(null);
  useEffect(() => {
    if (!me || viewCounted.current === eventId) return;
    viewCounted.current = eventId;
    whenShown(document, () => {
      // The answer is read, so the request finishes (it's otherwise left open).
      fetch(`/api/events/${eventId}/view`, { method: 'POST' }).then((r) => r.text()).catch(() => {});
    });
  }, [me, eventId]);

  // Coming Back from the payment page can restore this page exactly as it was
  // left — mid-"Booking…". Reset the button so they can try again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) setBooking(false); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  // A booking refused after pressing the bar's button: the reason is in the panel.
  const fromBar = useRef(false);
  useEffect(() => {
    if (error && fromBar.current) { fromBar.current = false; showPanel(); }
  }, [error]);

  useEffect(() => {
    if (!event || scrolledToBook.current || window.location.hash !== '#book') return;
    scrolledToBook.current = true;
    document.getElementById('book')?.scrollIntoView({ block: 'start' });
  }, [event]);

  // Check the discount code shortly after the member stops typing, so the
  // summary shows the discount — or "promotion already used" — before they pay.
  useEffect(() => {
    const code = discountCode.trim();
    setCoupon(null);
    setCouponError(null);
    if (!code || !me || !event?.fastmatchDiscounts) { setCheckingCode(false); return; }
    let stopped = false;
    async function check() {
      const res = await fetch(`/api/events/${eventId}/discount`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
      }).catch(() => null);
      const data = await res?.json().catch(() => ({}));
      if (stopped) return;
      setCheckingCode(false);
      // Without a connection it said "Checking…" for good, and nobody could
      // book. Now it says so, and tries again until there's an answer.
      if (!res) { setCouponError(NETWORK_ERROR); timer = setTimeout(check, 3000); return; }
      setError((e) => (e === NETWORK_ERROR ? null : e));
      setCouponError(res.ok ? null : typeof data.error === 'string' ? data.error : 'This discount code could not be checked.');
      if (res.ok) setCoupon(data);
    }
    setCheckingCode(true);
    let timer = setTimeout(check, 500);
    return () => { stopped = true; clearTimeout(timer); };
  }, [discountCode, me, event, eventId]);

  if (notFound) {
    return (
      <MessagePage>
        <h1 className="text-panel text-balance text-ink">This event isn&apos;t available.</h1>
        <ButtonLink href="/events" block>Back to upcoming events</ButtonLink>
      </MessagePage>
    );
  }
  // The details made on the server stay; only booking needs the rest.
  if (!event && loadFailed && preview) {
    return (
      <>
        {preview}
        {more}
        <BottomBar>
          <p role="alert" className="font-bold text-ink">Please reload the page to book.</p>
          <Button type="button" variant="secondary" size="card" onClick={() => window.location.reload()}>Reload</Button>
        </BottomBar>
      </>
    );
  }
  if (!event && loadFailed) {
    return (
      <MessagePage>
        <h1 className="sr-only">Event</h1>
        <LoadFailed />
        <Link href="/events" className={`${linkClass} self-center text-base`}>Back to upcoming events</Link>
      </MessagePage>
    );
  }
  if (!event) return preview ? <>{preview}{more}</> : <Container><PageLoader>Loading event…</PageLoader></Container>;

  // Switches the button to "Sold out": the whole night is full, or every
  // place for this member's gender is. How many have booked is never sent to
  // the page — Gil doesn't want members to see how full a night is.
  const soldOut = event.soldOut || event.fullForYou;
  // A finished, cancelled or hidden event shows why instead of the booking
  // panel: it used to look bookable, and could be paid for after the night.
  const closed = event.availability !== 'open';
  // Where check-in stands for this event tonight (src/lib/eventNight.ts).
  const nightState = checkInState(event);
  // Outside the event's age range: said here, rather than only when
  // "Continue to payment" is refused (the server checks it too).
  const myAge = me ? calculateAge(new Date(me.dateOfBirth)) : null;
  const outsideAge = myAge !== null && !event.alreadyBooked && (myAge < event.ageMin || myAge > event.ageMax);
  const canBook = !event.alreadyBooked && !soldOut && !closed && !outsideAge;
  const showFriends = !!me && canBook && event.groupDiscounts;

  const friends = [
    ...(showFriends ? males.map((f) => ({ ...f, gender: 'MALE' as const })) : []),
    ...(showFriends ? females.map((f) => ({ ...f, gender: 'FEMALE' as const })) : []),
  ];
  const clientErrors = me ? validateFriends(friends, { ageMin: event.ageMin, ageMax: event.ageMax, memberEmail: me.email }) : [];
  const flatIndex = (g: FriendGender, i: number) => (g === 'MALE' ? i : males.length + i);
  const fieldError = (g: FriendGender, i: number, field: FriendFieldError['field']) => {
    const idx = flatIndex(g, i);
    const server = serverErrors.find((e) => e.index === idx && e.field === field);
    if (server) return server.message;
    if (!submitted && !touched.has(`${idx}-${field}`)) return null;
    return clientErrors.find((e) => e.index === idx && e.field === field)?.message ?? null;
  };

  const quote = me
    ? priceBooking({
        cost: Number(event.cost),
        memberName: me.name,
        friends: friends.map((f) => ({ name: f.name.trim(), gender: f.gender })),
        coupon: coupon ? { code: coupon.code, type: coupon.type, amount: coupon.amount } : null,
        couponAlreadyUsed: coupon?.alreadyUsed ?? false,
      })
    : null;

  // Correcting the code or a friend's details also clears why the last try
  // was refused, which used to stay there until the button was pressed again.
  function setCount(g: FriendGender, n: number) {
    const resize = (prev: FriendForm[]) => (n > prev.length ? [...prev, ...Array.from({ length: n - prev.length }, blankFriend)] : prev.slice(0, n));
    if (g === 'MALE') setMales(resize); else setFemales(resize);
    setServerErrors([]);
    setError(null);
  }
  function editFriend(g: FriendGender, i: number, patch: Partial<FriendForm>) {
    const apply = (prev: FriendForm[]) => prev.map((f, j) => (j === i ? { ...f, ...patch } : f));
    if (g === 'MALE') setMales(apply); else setFemales(apply);
    setServerErrors((errs) => errs.filter((e) => e.index !== flatIndex(g, i)));
    setError(null);
  }
  const touch = (g: FriendGender, i: number, field: string) =>
    setTouched((t) => new Set(t).add(`${flatIndex(g, i)}-${field}`));

  async function handleBook() {
    setError(null);
    setErrorSteps([]);
    setSubmitted(true);
    if (clientErrors.length > 0) { setError('Please check your friends’ details.'); return; }
    if (couponError) { setError(couponError); return; }
    setBooking(true);
    const res = await fetch(`/api/events/${eventId}/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ discountCode: discountCode.trim() || undefined, friends }),
    }).catch(() => null);
    if (!res) { setBooking(false); setError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    // The button stays busy ("Booking…" with a spinner) while the browser
    // moves on to payment, login or the booked page — those can take a
    // second or two — and only comes back if the booking was refused.
    // A logged-out visitor can browse events but can't book one. Send them to
    // log in and return them to this event afterwards, rather than showing a
    // dead-end "Not authenticated" message with nothing to act on.
    // The discount code typed so far comes back with them.
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(eventHref(path, discountCode))}`);
      return;
    }
    if (!res.ok) {
      setBooking(false);
      if (Array.isArray(data.fieldErrors)) setServerErrors(data.fieldErrors);
      if (Array.isArray(data.unfinished)) setErrorSteps(data.unfinished);
      setError(data.error ?? 'Something went wrong. Please try again.');
      return;
    }
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
    } else {
      // How many friends they brought, so the booked page can say if any
      // couldn't be added (as Stripe's return address does for a payment).
      router.push(`/events/${eventId}/booked${friends.length ? `?friends=${friends.length}` : ''}`);
    }
  }

  // Anything still to do before this member can book, said up front rather
  // than only when the booking is refused.
  const setupSteps = me ? unfinishedSteps(me) : [];
  const here = eventHref(path, discountCode);
  // Logged out: known at once when the server made the preview.
  const visitor = me === null || (me === undefined && !!preview);
  const confirming = !!me && canBook;
  // Booked: on the night, the way in to check-in, rather than "This event has
  // finished" as soon as it starts.
  const bookedIn = event.alreadyBooked && event.availability !== 'cancelled' && nightState !== 'closed';

  return (
    <>
      <EventDetails
        event={event}
        sticky={confirming}
        whatToExpect={!event.noMatches && (event.availability === 'open' || bookedIn)}
        evenPlaces={evenPlaces}
        notice={confirming && setupSteps.length > 0 && (
          <Notice className="flex flex-col gap-2">
            <p className="font-bold text-ink">Before you can book</p>
            <SetupSteps steps={setupSteps} next={here} />
          </Notice>
        )}
        panel={(
          <>
            {/* "FastMatch Discounts" on the event decides whether codes apply. */}
            {event.fastmatchDiscounts && canBook && (
              <div className="flex flex-col gap-2">
                <label htmlFor="discount-code" className="text-base font-bold leading-[1.2] text-ink">Discount code <span className="font-medium text-ink-soft">(optional)</span></label>
                <TextInput
                  id="discount-code"
                  value={discountCode}
                  onChange={(e) => { setDiscountCode(e.target.value.toUpperCase()); setError(null); }}
                  autoComplete="off"
                  aria-describedby="discount-status"
                  aria-invalid={(couponError && couponError !== NETWORK_ERROR) || coupon?.alreadyUsed ? true : undefined}
                />
                {/* Room for one line, so the button below doesn't move. */}
                <div id="discount-status" aria-live="polite" className={visitor ? 'min-h-[25px]' : ''}>
                  {checkingCode && <p className="text-ink-soft">Checking…</p>}
                  {couponError && <FieldError>{couponError}</FieldError>}
                  {coupon && !coupon.alreadyUsed && (
                    <p className="flex items-center gap-2.5 font-bold text-ink">
                      <span aria-hidden="true" className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name="check" size={14} strokeWidth={2.6} /></span>
                      Code applied
                    </p>
                  )}
                  {coupon?.alreadyUsed && <FieldError>You&apos;ve already used this code</FieldError>}
                  {/* Codes are checked against the member's own history, so not before logging in. */}
                  {visitor && <p className="leading-[1.4] text-ink-soft">Codes are checked when you log in.</p>}
                </div>
              </div>
            )}

            {quote && canBook && (
              <div>
                <h2 className="mb-2 text-title text-ink">Booking details</h2>
                {quote.lines.map((l, i) => (
                  <div key={i} className="flex justify-between gap-4 py-1">
                    <span className={`min-w-0 break-words ${l.amount == null ? 'font-semibold text-violet' : 'text-ink-soft'}`}>{l.label}</span>
                    {l.amount != null && <span className={l.amount < 0 ? 'font-semibold text-violet' : 'text-ink'}>{formatPrice(l.amount)}</span>}
                  </div>
                ))}
                <div className="mt-2 flex justify-between border-t-2 border-ink pt-2 font-extrabold text-ink">
                  <span>Total</span><span>{formatPrice(quote.total)}</span>
                </div>
                <div className="flex justify-between pt-1 text-ink-soft">
                  <span>GST inc.</span><span>{formatPrice(quote.gstIncluded)}</span>
                </div>
              </div>
            )}

            {error && (
              <FormError>
                {error}
                {errorSteps.length > 0 && <div className="mt-2"><SetupSteps steps={errorSteps} next={here} /></div>}
              </FormError>
            )}

            {bookedIn ? (
              <div className="flex flex-col gap-3">
                <FormSuccess>You&apos;re booked in for this event.</FormSuccess>
                <CheckInAction eventId={event.id} cityName={event.city.name} state={nightState} opensAt={checkInWindow(event).opens}
                  checkedIn={event.checkedIn} noMatches={event.noMatches} />
              </div>
            ) : closed ? (
              <p role="status" className="rounded-tile bg-lilac px-5 py-4 text-center text-[17px] font-bold leading-normal text-ink">
                {CLOSED_MESSAGE[event.availability as Exclude<EventDetail['availability'], 'open'>]}
                {event.availability === 'finished' && <> See our <Link href="/events" className={linkClass}>upcoming events</Link>.</>}
              </p>
            ) : event.alreadyBooked ? (
              <FormSuccess>You&apos;re already booked in for this event.</FormSuccess>
            ) : outsideAge ? (
              // The Book buttons in the events tables lead here (the user,
              // 7 Oct): said kindly, with the way to the events that suit.
              <div role="status" className="flex flex-col gap-1.5 rounded-tile bg-lilac px-5 py-4 text-center text-ink-soft">
                <p className="text-[19px] font-extrabold text-ink">Not your age group</p>
                <p className="leading-normal">This event is for ages {event.ageMin} to {event.ageMax}. Here are the events for your age group.</p>
                <Link href="/events" className={`${linkClass} tap-room mt-1 leading-normal`}>See events for your age group</Link>
              </div>
            ) : (
              <Button onClick={handleBook} disabled={booking || soldOut || checkingCode} loading={booking} block wrap>
                {soldOut
                  ? 'Sold out'
                  : booking
                    ? 'Booking…'
                    : !quote
                      ? <>Book a seat<Icon name="arrow-right" strokeWidth={2.2} /></>
                      : quote.total > 0
                        ? `Continue to payment (${formatPrice(quote.total)})`
                        : 'Confirm booking'}
              </Button>
            )}

            {visitor && canBook && <VisitorNotes event={event} />}
          </>
        )}
      >
        {confirming && (
          <>
            <Card>
              <h2 className={CARD_TITLE}>Please confirm your details</h2>
              <p className="mt-1 text-ink-soft">This is who we&apos;re booking in.</p>
              <dl className="mt-3 divide-y divide-line">
                <DetailRow label="Name" value={me.name} />
                <DetailRow label="Email" value={me.email} />
                <DetailRow label="Mobile" value={me.mobile} />
                <DetailRow label="Date of birth" value={new Date(me.dateOfBirth).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} />
                <DetailRow label="Gender" value={me.gender === 'MALE' ? 'Male' : 'Female'} />
              </dl>
              <p className="mt-3 leading-[1.55] text-ink-soft">
                Something wrong? <Link href="/account/edit-profile" className={linkClass}>Update your details</Link> before booking.
              </p>
            </Card>

            {showFriends && (
              <section aria-labelledby="friends-title" className="rounded-card bg-lilac p-[clamp(20px,1.8vw,26px)]">
                <h2 id="friends-title" className={CARD_TITLE}>Would you like to bring any friends?</h2>
                <p className="mt-1 leading-[1.55] text-ink-soft">
                  Every friend you bring gives <strong className="text-ink">you</strong> a ${GROUP_DISCOUNT_PER_FRIEND} discount. You pay for your friends as part of this booking. Each friend must be in this event&apos;s age range.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <Field label="Male friends">
                    <SelectInput value={males.length} onChange={(e) => setCount('MALE', Number(e.target.value))}>
                      {Array.from({ length: MAX_FRIENDS_PER_GENDER + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                    </SelectInput>
                  </Field>
                  <Field label="Female friends">
                    <SelectInput value={females.length} onChange={(e) => setCount('FEMALE', Number(e.target.value))}>
                      {Array.from({ length: MAX_FRIENDS_PER_GENDER + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                    </SelectInput>
                  </Field>
                </div>

                {([['MALE', males], ['FEMALE', females]] as const).map(([g, list]) =>
                  list.map((f, i) => (
                    <div key={`${g}-${i}`} className="mt-4 rounded-admin border border-line bg-white p-4 sm:p-5">
                      <h3 className="mb-4 text-title text-ink">{g === 'MALE' ? 'Male' : 'Female'} friend {i + 1}</h3>
                      {/* autoComplete off: otherwise the browser offers the MEMBER's
                          own saved name, email and mobile for their friend. */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Full name" error={fieldError(g, i, 'name')}>
                          <TextInput autoComplete="off" value={f.name} onChange={(e) => editFriend(g, i, { name: e.target.value })} onBlur={() => touch(g, i, 'name')} />
                        </Field>
                        <Field label="Mobile" error={fieldError(g, i, 'mobile')}>
                          <TextInput type="tel" autoComplete="off" placeholder="e.g. 0412345678" value={f.mobile} onChange={(e) => editFriend(g, i, { mobile: e.target.value })} onBlur={() => touch(g, i, 'mobile')} />
                        </Field>
                        <Field label="Email" error={fieldError(g, i, 'email')}>
                          <TextInput type="email" autoComplete="off" value={f.email} onChange={(e) => editFriend(g, i, { email: e.target.value })} onBlur={() => touch(g, i, 'email')} />
                        </Field>
                        {/* Their age is worked out from this and checked against the
                            event's age range as soon as a date is picked. */}
                        <Field label="Date of birth" error={fieldError(g, i, 'dateOfBirth')}>
                          <TextInput type="date" max={todayIso()} autoComplete="off" value={f.dateOfBirth}
                            onChange={(e) => { editFriend(g, i, { dateOfBirth: e.target.value }); touch(g, i, 'dateOfBirth'); }} />
                        </Field>
                      </div>
                    </div>
                  )),
                )}
              </section>
            )}
          </>
        )}
      </EventDetails>
      {more}
      {canBook && (
        <EventBar event={event}>
          {/* A visitor goes on to log in, as with the button in the panel. A
              member goes to the panel, to see the details and the total first. */}
          <Button type="button" size="card" onClick={visitor ? () => { fromBar.current = true; handleBook(); } : showPanel} disabled={visitor && booking} loading={visitor && booking} className="!px-[clamp(15px,calc(23vw-67.8px),22px)]">
            {visitor && booking ? 'Booking…' : <>Book a seat<Icon name="arrow-right" size={18} strokeWidth={2.2} className="max-md:hidden" /></>}
          </Button>
        </EventBar>
      )}
    </>
  );
}

/** The bar at the bottom of the screen: this event in a few words, and its button. */
function EventBar({ event, children }: { event: EventDetail; children: ReactNode }) {
  const { weekday, day, month, time } = eventDateParts(event.startsAt, event.city.name);
  return (
    <BottomBar>
      <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 font-medium leading-[1.35] text-ink-soft">
        <span className="whitespace-nowrap rounded-full bg-lime px-[13px] py-2 font-extrabold leading-none text-plum">
          {weekday} {day} {month} · <span className="md:hidden">{eventPrice(event.cost)}</span>
          <span className="max-md:hidden">{time}<ZoneNote startsAt={event.startsAt} city={event.city.name} /></span>
        </span>
        <span className="max-md:hidden">
          <strong className="font-bold text-ink">{agesText(event)}</strong>
          <span className="max-lg:hidden"> · {event.venue.name}, {suburbOf(event.venue.address, event.city.name)}</span>
        </span>
      </p>
      <div className="flex items-center gap-[18px]">
        <p className="flex items-baseline gap-2 max-md:hidden">
          <span className="text-card text-ink">{eventPrice(event.cost)}</span>
          {event.offering && <span className="text-sm font-semibold leading-[1.3] text-ink-soft">{event.offering}</span>}
        </p>
        {children}
      </div>
    </BottomBar>
  );
}

function showPanel() {
  const panel = document.getElementById('book');
  panel?.scrollIntoView({ block: 'start' });
  panel?.focus({ preventScroll: true });
}

/** This event's page, with a discount code typed so far (so it survives logging in or signing up). */
function eventHref(path: string, code: string): string {
  const c = code.trim();
  return `${path}${c ? `?code=${encodeURIComponent(c)}` : ''}`;
}

const CLOSED_MESSAGE = {
  finished: 'This event has finished.',
  cancelled: 'This event was cancelled.',
  'not-open': 'This event isn’t open for booking.',
} as const;

const CARD_TITLE = 'text-step text-balance text-ink';
