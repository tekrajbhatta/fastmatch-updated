'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Icon, type IconName } from '@/components/Icon';
import ResendConfirmation from '@/components/ResendConfirmation';
import BookedTicket, { type BookedEvent } from '@/components/site/BookedTicket';
import { Button, ButtonLink } from '@/components/site/button';
import EmailText from '@/components/site/EmailText';
import { AllEventsLink } from '@/components/site/EventGrid';
import { FormError, Notice } from '@/components/site/form';
import KeepPlace from '@/components/site/KeepPlace';
import { Container, FormCard, FormTitle, LoadingNote, SectionTitle, SplitLayout } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import SessionExpired from '@/components/site/SessionExpired';
import { initialsOf } from '@/components/siteHeaderLayout';
import { verifyMobileHref } from '@/lib/accountSetup';
import { FRANCHISE_DETAILS_BY_GIL } from '@/lib/franchiseText';
import { NETWORK_ERROR } from '@/lib/networkError';
import { formatEventForViewer, timeZoneForCity } from '@/lib/timezone';

interface Me { id: string; name: string; email: string; agreedTerms: boolean; isAdmin: boolean; isFranchisee?: boolean; emailVerified: boolean; mobileVerified: boolean; mobile: string; marketingOptIn: boolean; }

export default function AccountPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  // Tracked separately from `me`. Testing `!me` alone can't tell "the fetch
  // hasn't come back yet" apart from "logged out", so every member saw a
  // flash of "Please log in" before their own account loaded.
  const [loaded, setLoaded] = useState(false);
  // The site couldn't be reached: not the same as being logged out.
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => setMe(data.member))
      .catch(() => setLoadFailed(true))
      .finally(() => setLoaded(true));
  }, []);

  // Both buttons show a spinner while their request runs. Log out stays busy
  // through the redirect to /login, which itself takes a moment.
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);

  async function handleLogout() {
    setLogoutError(null);
    setLoggingOut(true);
    const res = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    if (!res) { setLogoutError(NETWORK_ERROR); setLoggingOut(false); return; }
    router.push('/login');
    router.refresh();
  }

  async function acceptTerms() {
    setAccepting(true);
    setTermsError(null);
    const res = await fetch('/api/account/accept-terms', { method: 'POST' }).catch(() => null).finally(() => setAccepting(false));
    // Only once it's saved: the notice used to go whatever the answer, and
    // the next booking was then refused for terms not accepted.
    if (!res) { setTermsError(NETWORK_ERROR); return; }
    if (res.status === 401) { setTermsError('Your session has expired. Please log in again.'); return; }
    if (!res.ok) { setTermsError('Sorry, that didn’t save. Please try again.'); return; }
    setMe((m) => (m ? { ...m, agreedTerms: true } : m));
  }

  if (!me) {
    return (
      <SplitLayout eyebrow="Your details" title="My account">
        <FormCard>
          {/* Middleware keeps logged-out visitors off this page entirely, so no member here means a
              session that expired or was rejected. They come back here once they log in again. */}
          {loadFailed ? <LoadFailed /> : loaded ? <SessionExpired next="/account" /> : <LoadingNote>Loading your details…</LoadingNote>}
        </FormCard>
      </SplitLayout>
    );
  }

  // Gil, or a franchisee: staff have no event news to subscribe to.
  const isStaff = me.isAdmin || !!me.isFranchisee;
  const unfinished = !me.agreedTerms || !me.emailVerified || !me.mobileVerified;

  return (
    <>
      <SplitLayout
        eyebrow="Your details"
        title="My account"
        // As tall as Settings, but not as Settings with everything to do above it.
        fillIntro={!unfinished}
        intro={(
          <div className="mt-2 flex flex-1 flex-col justify-between gap-[18px] rounded-card border border-line bg-white p-[clamp(22px,2.6vw,34px)] shadow-card">
            <div className="flex items-center gap-[18px]">
              <span aria-hidden="true" className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-violet text-[24px] font-extrabold leading-none text-white md:h-[72px] md:w-[72px] md:text-[26px]">
                {initialsOf(me.name) || <Icon name="user" size={30} />}
              </span>
              <div className="min-w-0">
                <p className="break-words text-[26px] font-extrabold leading-[1.2] tracking-[-0.02em] text-ink">{me.name}</p>
                <p className="leading-[1.55] text-ink-soft"><EmailText>{me.email}</EmailText></p>
              </div>
            </div>
            {/* Confirmation status at a glance; what isn't confirmed is explained beside it. */}
            <dl className="border-t border-line">
              <Status label="Email address" ok={me.emailVerified}>{me.emailVerified ? 'Confirmed' : 'Not confirmed'}</Status>
              <Status label="Mobile number" ok={me.mobileVerified}>{me.mobileVerified ? 'Confirmed' : 'Not confirmed'}</Status>
              {/* Blasts: theirs to turn on or off (Gil, Q15). Not for staff. */}
              {!isStaff && <Status label="Event news and offers" ok={me.marketingOptIn} optional>{me.marketingOptIn ? 'Subscribed' : 'Not subscribed'}</Status>}
            </dl>
          </div>
        )}
      >
        <div className="flex flex-1 flex-col gap-6">
          {unfinished && (
            <FormCard>
              <FormTitle>Before you can book events</FormTitle>
              {!me.agreedTerms && (
                <Notice className="flex flex-col gap-3">
                  <p className="font-bold text-ink">Please accept our Terms &amp; Conditions to book events.</p>
                  <Button onClick={acceptTerms} disabled={accepting} loading={accepting} block wrap>I agree to the Terms &amp; Privacy Policy</Button>
                  {termsError && <FormError>{termsError}</FormError>}
                </Notice>
              )}
              {!me.emailVerified && (
                <Notice className="flex flex-col gap-3">
                  <p className="font-bold text-ink">Your email address isn&apos;t confirmed yet, so you can&apos;t book events.</p>
                  <p>Use the link in the email we sent you, or get a new one:</p>
                  <ResendConfirmation />
                </Notice>
              )}
              {!me.mobileVerified && (
                <Notice className="flex flex-col gap-3">
                  <p className="font-bold text-ink">Your mobile number isn&apos;t confirmed yet, so you can&apos;t book events.</p>
                  {me.mobile.trim() ? (
                    <>
                      <p>We text a 6-digit code to <span className="whitespace-nowrap">{me.mobile}</span>.</p>
                      <ButtonLink href={verifyMobileHref('/account')} block>Confirm your mobile</ButtonLink>
                    </>
                  ) : (
                    // Imported from the old site without one, as on Finish setting up your account.
                    <>
                      <p>Your account doesn&apos;t have a mobile number yet. Add one in your profile, and we&apos;ll text you a code to confirm it.</p>
                      <ButtonLink href="/account/edit-profile" block>Add your mobile number</ButtonLink>
                    </>
                  )}
                </Notice>
              )}
            </FormCard>
          )}

          <FormCard className="flex-1 !gap-3.5">
            <FormTitle>Settings</FormTitle>
            <ul>
              {/* Only actions that belong to THIS member's account. Contact us,
                  Privacy policy and Terms & conditions all live in the site footer
                  on every page, for every role, so listing them here as well was a
                  second route to the same three pages. */}
              {/* A franchisee's details are set by Gil, on the Franchises page. */}
              {me.isFranchisee ? (
                <li className="border-b border-line py-4 leading-normal text-ink-soft">{FRANCHISE_DETAILS_BY_GIL}</li>
              ) : (
                <Setting icon="user" href="/account/edit-profile" label="Edit profile" note="Keep your details up to date" />
              )}
              <Setting icon="lock" href="/account/change-password" label="Change password" note="Use at least 8 characters" />
              {/* Marketing is for members; an admin account has nothing to
                  unsubscribe from. Unsubscribing stops texts as well as emails. */}
              {!isStaff && (me.marketingOptIn
                ? <Setting icon="bell" href="/account/unsubscribe" label="Unsubscribe from event news and offers" note="Stop emails and texts about events and offers" />
                : <Setting icon="bell" href="/account/unsubscribe" label="Subscribe to event news and offers" note="Get emails and texts about events and offers" />)}
            </ul>
            <div className="mt-auto flex flex-col gap-3 pt-3">
              {logoutError && <FormError>{logoutError}</FormError>}
              <Button variant="secondary" block onClick={handleLogout} disabled={loggingOut} loading={loggingOut}>
                {!loggingOut && <Icon name="log-out" size={20} />}Log out
              </Button>
            </div>
          </FormCard>
        </div>
      </SplitLayout>
      <NextEvent />
    </>
  );
}

/** One line of the member's card. What must be done to book is amber until it is; news and offers are their choice. */
function Status({ label, ok, optional = false, children }: { label: string; ok: boolean; optional?: boolean; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3.5 last:border-b-0 last:pb-0">
      <dt className="font-semibold leading-[1.4] text-ink-soft">{label}</dt>
      <dd className={`inline-flex flex-none items-center gap-[7px] whitespace-nowrap rounded-full px-[13px] py-2 leading-none ${
        ok ? 'bg-lime font-extrabold text-plum' : optional ? 'bg-lilac font-bold text-plum' : 'bg-amber-soft font-bold text-amber'
      }`}
      >
        {(ok || !optional) && <Icon name={ok ? 'check' : 'alert'} size={16} strokeWidth={ok ? 2.6 : 2} />}{children}
      </dd>
    </div>
  );
}

function Setting({ icon, href, label, note }: { icon: IconName; href: string; label: string; note: string }) {
  return (
    <li className="border-b border-line">
      <Link href={href} className="flex min-h-[76px] items-center gap-4 rounded-md px-1 py-3.5 text-ink transition-colors hover:text-violet focus-ring">
        <span aria-hidden="true" className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-full bg-lilac text-violet"><Icon name={icon} size={22} /></span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[17px] font-bold leading-[1.35]">{label}</span>
          <span className="leading-[1.4] text-ink-soft">{note}</span>
        </span>
        <Icon name="chevron-right" size={20} strokeWidth={2.2} className="flex-none text-violet" />
      </Link>
    </li>
  );
}

/** The first event they're booked into, if there is one. */
function NextEvent() {
  const [event, setEvent] = useState<BookedEvent | null>(null);
  useEffect(() => {
    // Extra: without it the rest of the page still does its work.
    fetch('/api/account/bookings').then((r) => (r.ok ? r.json() : [])).then((b) => setEvent((Array.isArray(b) && b[0]) || null)).catch(() => {});
  }, []);
  if (!event) return null;
  const date = new Date(event.startsAt)
    .toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: timeZoneForCity(event.city.name) })
    .replace(',', '');
  return (
    <section aria-labelledby="next-title" className="bg-white py-[clamp(44px,5vw,76px)]">
      <KeepPlace />
      <Container className="flex flex-col gap-[26px]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-2">
            <SectionTitle id="next-title">Your next event</SectionTitle>
            <p className="text-[17px] leading-normal text-ink-soft">
              {date}, <span className="whitespace-nowrap">{formatEventForViewer(event.startsAt, event.city.name).time}</span> in {event.city.name}.
            </p>
          </div>
          <AllEventsLink className="" />
        </div>
        <BookedTicket event={event} />
      </Container>
    </section>
  );
}
