'use client';

import { useState, useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, Container, PageHero, PageLoader, BackLink } from '@/components/site/layout';
import { Field, FieldError, FormError, FormSuccess, Notice, SelectInput, TextInput } from '@/components/site/form';
import { Button, linkClass } from '@/components/site/button';
import { venueLineWithCity } from '@/lib/venue';
import { eventDescription, eventPhoto } from '@/lib/eventFallbacks';
import { formatEventForViewer } from '@/lib/timezone';
import { priceBooking, GROUP_DISCOUNT_PER_FRIEND, MAX_FRIENDS_PER_GENDER, type CouponType } from '@/lib/bookingPrice';
import { validateFriends, type FriendFieldError, type FriendGender } from '@/lib/friendBooking';
import { unfinishedSteps, type SetupStep } from '@/lib/accountSetup';
import SetupSteps from '@/components/site/SetupSteps';
import CheckInAction from '@/components/site/CheckInAction';
import { checkInState, checkInWindow } from '@/lib/eventNight';
import { formatPrice } from '@/lib/price';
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
 */
export default function EventPage({ eventId, path, preview }: { eventId: string; path: string; preview?: ReactNode }) {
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
  const latestCode = useRef('');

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

  useEffect(() => {
    if (!event || scrolledToBook.current || window.location.hash !== '#book') return;
    scrolledToBook.current = true;
    document.getElementById('book')?.scrollIntoView({ block: 'start' });
  }, [event]);

  // Check the discount code shortly after the member stops typing, so the
  // summary shows the discount — or "promotion already used" — before they pay.
  useEffect(() => {
    const code = discountCode.trim();
    latestCode.current = code;
    setCoupon(null);
    setCouponError(null);
    if (!code || !me || !event?.fastmatchDiscounts) { setCheckingCode(false); return; }
    setCheckingCode(true);
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/events/${eventId}/discount`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (latestCode.current !== code) return;
      setCheckingCode(false);
      if (res.ok) setCoupon(data);
      else setCouponError(typeof data.error === 'string' ? data.error : 'This discount code could not be checked.');
    }, 500);
    return () => clearTimeout(timer);
  }, [discountCode, me, event, eventId]);

  if (notFound) {
    return (
      <Container className="py-16">
        <BackLink href="/events" label="Back to upcoming events" className="mb-3" />
        <p className="text-base text-ink-600">This event isn&apos;t available.</p>
      </Container>
    );
  }
  // The details made on the server stay; only booking needs the rest.
  if (!event && loadFailed && preview) {
    return (
      <>
        {preview}
        <Container className="flex flex-col items-center gap-3 pb-16 text-center">
          <p className="text-base text-ink-600">Please reload the page to book.</p>
          <Button type="button" variant="secondary" onClick={() => window.location.reload()}>Reload</Button>
        </Container>
      </>
    );
  }
  if (!event && loadFailed) {
    return (
      <Container className="py-16">
        <BackLink href="/events" label="Back to upcoming events" className="mb-3" />
        <FormError>{NETWORK_ERROR}</FormError>
      </Container>
    );
  }
  if (!event) return preview ?? <Container><PageLoader>Loading event…</PageLoader></Container>;

  // The event's own local time, with "(Perth time)" if the viewer's differs.
  const when = formatEventForViewer(event.startsAt, event.city.name);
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

  function setCount(g: FriendGender, n: number) {
    const resize = (prev: FriendForm[]) => (n > prev.length ? [...prev, ...Array.from({ length: n - prev.length }, blankFriend)] : prev.slice(0, n));
    if (g === 'MALE') setMales(resize); else setFemales(resize);
    setServerErrors([]);
  }
  function editFriend(g: FriendGender, i: number, patch: Partial<FriendForm>) {
    const apply = (prev: FriendForm[]) => prev.map((f, j) => (j === i ? { ...f, ...patch } : f));
    if (g === 'MALE') setMales(apply); else setFemales(apply);
    setServerErrors((errs) => errs.filter((e) => e.index !== flatIndex(g, i)));
  }
  const touch = (g: FriendGender, i: number, field: string) =>
    setTouched((t) => new Set(t).add(`${flatIndex(g, i)}-${field}`));

  async function handleBook() {
    setError(null);
    setErrorSteps([]);
    setSubmitted(true);
    if (clientErrors.length > 0) { setError('Please check your friends’ details below.'); return; }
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

  // The main column holds the photo and blurb, plus — for a member who can
  // book — the details check and the friends form. With none of those the
  // booking card centres itself.
  // The event's own photo and description, or its venue's when it has none.
  const photo = eventPhoto(event);
  const description = eventDescription(event);
  const hasMain = !!photo || !!description || (!!me && canBook);
  // Anything still to do before this member can book, said up front rather
  // than only when the booking is refused.
  const setupSteps = me ? unfinishedSteps(me) : [];
  const here = eventHref(path, discountCode);

  return (
    <>
      <PageHero
        back={{ href: '/events', label: 'Back to upcoming events' }}
        size="event"
        eyebrow={event.theme.name}
        title={event.name}
        lead={venueLineWithCity(event.venue, event.city.name)}
        aside={
          // The venue's logo beside its name, on a white tile — logos are
          // drawn for white backgrounds and vanish on the purple.
          event.venue.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.venue.logoUrl} alt={event.venue.name} className="h-16 w-16 shrink-0 rounded-2xl bg-white object-contain p-2 md:h-24 md:w-24" />
          ) : undefined
        }
      />

      <section className="pb-[clamp(56px,6.7vw,96px)] pt-[clamp(20px,3.9vw,56px)]">
        <Container className="flex flex-wrap items-start justify-center gap-[clamp(24px,4.4vw,64px)]">
          {hasMain && (
            <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-[clamp(20px,2.2vw,32px)]">
              {me && canBook && setupSteps.length > 0 && (
                <Notice className="flex flex-col gap-2">
                  <p className="font-bold">Before you can book</p>
                  <SetupSteps steps={setupSteps} next={here} />
                </Notice>
              )}

              {/* The event's own photo, uploaded on the event form, or its venue's
                  picture when it has none. Nothing renders if neither has one, so
                  the page still reads correctly. */}
              {photo && (
                <div className="aspect-[16/7] overflow-hidden rounded-bubble bg-[#E9E0EF]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt={event.name} className="block h-full w-full object-cover" />
                </div>
              )}

              {/* Directly under the photo, where Gil asked for it — the blurb sells
                  the night, so it belongs above the price and the button rather than
                  below them. The venue's description when the event has none of its
                  own. whitespace-pre-line keeps the admin's line breaks: the field
                  is a textarea and people write in paragraphs. */}
              {description && (
                <div className="max-w-[660px] whitespace-pre-line text-[clamp(17px,1.3vw,19px)] leading-[1.65] text-[#3E3548] text-pretty">
                  {description}
                </div>
              )}

              {me && canBook && (
                <Card>
                  <h2 className={CARD_TITLE}>Please confirm your details</h2>
                  <p className="mt-1 text-[15px] text-ink-600">This is who we&apos;re booking in.</p>
                  <dl className="mt-3 divide-y divide-line">
                    <Row label="Name" value={me.name} />
                    <Row label="Email" value={me.email} />
                    <Row label="Mobile" value={me.mobile} />
                    <Row label="Date of birth" value={new Date(me.dateOfBirth).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} />
                    <Row label="Gender" value={me.gender === 'MALE' ? 'Male' : 'Female'} />
                  </dl>
                  <p className="mt-4 text-sm text-ink-600">
                    Something wrong? <Link href="/account/edit-profile" className={linkClass}>Update your details</Link> before booking.
                  </p>
                </Card>
              )}

              {showFriends && (
                <Card>
                  <h2 className={CARD_TITLE}>Would you like to bring any friends?</h2>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-600">
                    Every friend you bring gives <strong className="text-ink-900">you</strong> a ${GROUP_DISCOUNT_PER_FRIEND} discount. You pay for your friends as part of this booking.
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
                      <div key={`${g}-${i}`} className="mt-4 rounded-[20px] border border-line bg-cream-50 p-4 sm:p-5">
                        <h3 className="mb-4 text-base font-extrabold text-ink-900">{g === 'MALE' ? 'Male' : 'Female'} friend {i + 1}</h3>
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
                </Card>
              )}
            </div>
          )}

          {/* "Book" in the members' events table lands here (/events/:id#book). */}
          <aside id="book" className="sticky top-[calc(var(--header-h)+24px)] min-w-0 flex-[0_1_420px] scroll-mt-6">
            <div className="flex flex-col gap-5 rounded-[28px] border border-line bg-white p-[clamp(20px,2vw,28px)] shadow-[0_24px_48px_-28px_rgba(45,24,72,0.4)]">
              <dl className="flex flex-col">
                <div className="border-b border-line pb-4">
                  <dt className="text-sm font-semibold text-ink-600">Date &amp; time</dt>
                  <dd className="mt-1 text-lg font-bold leading-[1.4] text-ink-900">
                    {when.longDate}, {when.time}
                    {when.note && <> <span className="whitespace-nowrap">({when.note})</span></>}
                  </dd>
                </div>
                <div className="pt-4">
                  <dt className="text-sm font-semibold text-ink-600">Ages</dt>
                  <dd className="mt-1 text-lg font-bold leading-[1.4] text-ink-900">{event.ageMin}–{event.ageMax}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-end gap-x-5 gap-y-4 rounded-[20px] bg-plum-50 p-5">
                <div className="flex-[1_1_110px]">
                  <p className="text-sm font-semibold text-ink-600">Ticket price</p>
                  <p className="mt-1 font-display text-[44px] font-extrabold leading-none tracking-[-0.02em] text-plum-700">{formatPrice(event.cost)}</p>
                  {/* What the price includes ("inc one drink"), if anything. */}
                  {event.offering && <p className="mt-2 text-[15px] font-semibold text-ink-900">{event.offering}</p>}
                </div>
                {/* "FastMatch Discounts" on the event decides whether codes apply. */}
                {event.fastmatchDiscounts && canBook && (
                  <div className="flex flex-[1_1_170px] flex-col gap-2">
                    <label htmlFor="discount-code" className="text-sm font-semibold text-ink-600">Discount code</label>
                    <TextInput
                      id="discount-code"
                      value={discountCode}
                      onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                      placeholder="Optional"
                      aria-describedby="discount-status"
                      aria-invalid={couponError || coupon?.alreadyUsed ? true : undefined}
                      className="!h-12 !px-3.5"
                    />
                    <div id="discount-status" aria-live="polite">
                      {checkingCode && <p className="text-sm text-ink-600">Checking…</p>}
                      {couponError && <FieldError>{couponError}</FieldError>}
                      {coupon && !coupon.alreadyUsed && <p className="text-sm font-bold text-plum-700">✓ Code applied</p>}
                      {coupon?.alreadyUsed && <FieldError>You&apos;ve already used this code</FieldError>}
                      {/* Codes are checked against the member's own history, so not before logging in. */}
                      {me === null && <p className="text-sm text-ink-600">Codes are checked when you log in.</p>}
                    </div>
                  </div>
                )}
              </div>

              {quote && canBook && (
                <div>
                  <h2 className="mb-2 text-base font-extrabold text-ink-900">Booking details</h2>
                  <div className="text-[15px]">
                    {quote.lines.map((l, i) => (
                      <div key={i} className="flex justify-between gap-4 py-1">
                        <span className={l.amount == null ? 'font-semibold text-coral-700' : 'text-ink-600'}>{l.label}</span>
                        {l.amount != null && <span className={l.amount < 0 ? 'font-semibold text-plum-700' : 'text-ink-900'}>{formatPrice(l.amount)}</span>}
                      </div>
                    ))}
                    <div className="mt-2 flex justify-between border-t-2 border-ink-900 pt-2 font-extrabold text-ink-900">
                      <span>Total</span><span>{formatPrice(quote.total)}</span>
                    </div>
                    <div className="flex justify-between py-1 text-sm text-ink-600">
                      <span>GST inc.</span><span>{formatPrice(quote.gstIncluded)}</span>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <FormError>
                  {error}
                  {errorSteps.length > 0 && <div className="mt-2"><SetupSteps steps={errorSteps} next={here} /></div>}
                </FormError>
              )}

              {/* Booked: on the night, the way in to check-in, rather than
                  "This event has finished" as soon as it starts. */}
              {event.alreadyBooked && event.availability !== 'cancelled' && nightState !== 'closed' ? (
                <div className="flex flex-col gap-3">
                  <FormSuccess>You&apos;re booked in for this event.</FormSuccess>
                  <CheckInAction eventId={event.id} cityName={event.city.name} state={nightState} opensAt={checkInWindow(event).opens}
                    checkedIn={event.checkedIn} noMatches={event.noMatches} block />
                </div>
              ) : closed ? (
                <p role="status" className="rounded-[20px] bg-plum-50 px-5 py-4 text-center text-[17px] font-bold text-ink-900">
                  {CLOSED_MESSAGE[event.availability as Exclude<EventDetail['availability'], 'open'>]}
                </p>
              ) : event.alreadyBooked ? (
                <FormSuccess>You&apos;re already booked in for this event.</FormSuccess>
              ) : outsideAge ? (
                // The Book buttons in the events tables lead here (the user,
                // 7 Oct): said kindly, with the way to the events that suit.
                <div role="status" className="flex flex-col gap-1.5 rounded-[20px] bg-plum-50 px-5 py-4 text-center">
                  <p className="text-[19px] font-extrabold text-ink-900">Not your age group</p>
                  <p className="text-[15px] text-ink-600">
                    This event is for ages {event.ageMin}–{event.ageMax}. Have a look at the events for your age group, there&apos;s sure to be one that suits you.
                  </p>
                  <Link href="/events" className={`${linkClass} mt-1`}>See events for your age group</Link>
                </div>
              ) : (
                <Button onClick={handleBook} disabled={booking || soldOut || checkingCode} loading={booking} block size="hero">
                  {soldOut
                    ? 'Sold out'
                    : booking
                      ? 'Booking…'
                      : !quote
                        ? 'Book this event'
                        : quote.total > 0
                          ? `Continue to payment (${formatPrice(quote.total)})`
                          : 'Confirm booking'}
                </Button>
              )}
            </div>
          </aside>
        </Container>
      </section>
    </>
  );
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

const CARD_TITLE = 'font-display text-[clamp(22px,1.8vw,26px)] font-extrabold leading-tight tracking-[-0.02em] text-ink-900';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-[15px]">
      <dt className="text-ink-600">{label}</dt>
      <dd className="min-w-0 break-words text-right font-bold text-ink-900">{value}</dd>
    </div>
  );
}
