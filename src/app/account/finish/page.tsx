'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { DonePage, SplitLayout, FormCard, LoadingNote } from '@/components/site/layout';
import { Button, ButtonLink, linkClass } from '@/components/site/button';
import EmailText from '@/components/site/EmailText';
import { FormError, Notice } from '@/components/site/form';
import ResendConfirmation from '@/components/ResendConfirmation';
import LoadFailed from '@/components/site/LoadFailed';
import { JOIN_PHOTO_LOW } from '@/components/site/photos';
import SessionExpired from '@/components/site/SessionExpired';
import { safeNext } from '@/lib/safeNext';
import { unfinishedSteps, finishSetupHref, verifyMobileHref } from '@/lib/accountSetup';

interface Me { email: string; mobile: string; emailVerified: boolean; mobileVerified: boolean; agreedTerms: boolean; passwordSetByAdmin: boolean }

/**
 * "Finish setting up your account" — where a member with something still to
 * do before booking lands after logging in, and where the event page's
 * "Confirm your email" and "Accept the terms" links lead. Each unfinished
 * step with what sorts it out; then on to wherever they were going (?next=).
 * Nothing here is compulsory: "Skip for now" always carries on.
 */
function FinishSetupInner() {
  const nextParam = useSearchParams().get('next');
  const [me, setMe] = useState<Me | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [keeping, setKeeping] = useState(false);
  // Each box shows its own problem, next to the button that was pressed.
  const [termsError, setTermsError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  // The site couldn't be reached at all: not the same as being logged out.
  const [loadFailed, setLoadFailed] = useState(false);
  const [next, setNext] = useState('/events');

  useEffect(() => {
    setNext(safeNext(nextParam, '/events', window.location.origin));
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => setMe(d.member))
      .catch(() => setLoadFailed(true))
      .finally(() => setLoaded(true));
  }, [nextParam]);

  async function acceptTerms() {
    setTermsError(null);
    setAccepting(true);
    const res = await fetch('/api/account/accept-terms', { method: 'POST' }).catch(() => null).finally(() => setAccepting(false));
    if (!res?.ok) { setTermsError('That didn’t work. Please try again.'); return; }
    setMe((m) => (m ? { ...m, agreedTerms: true } : m));
  }

  // Keeps the password the admin set: they aren't asked again.
  async function keepPassword() {
    setPasswordError(null);
    setKeeping(true);
    const res = await fetch('/api/account/keep-password', { method: 'POST' }).catch(() => null).finally(() => setKeeping(false));
    if (!res?.ok) { setPasswordError('That didn’t work. Please try again.'); return; }
    setMe((m) => (m ? { ...m, passwordSetByAdmin: false } : m));
  }

  if (!me) {
    return (
      <SplitLayout title="Finish setting up your account" photo={JOIN_PHOTO_LOW}>
        <FormCard>{!loaded ? <LoadingNote>Loading…</LoadingNote> : loadFailed ? <LoadFailed /> : <SessionExpired next={finishSetupHref(next)} />}</FormCard>
      </SplitLayout>
    );
  }

  const steps = unfinishedSteps(me);
  // Added by the admin with a password they were given: keep it, or choose
  // their own. Optional, unlike the steps above.
  const askPassword = me.passwordSetByAdmin;
  // After the mobile code, back here if something else is still to do.
  const afterMobile = steps.some((s) => s !== 'mobile') || askPassword ? finishSetupHref(next) : next;
  const allDone = steps.length === 0 && !askPassword;

  if (allDone) {
    return (
      <DonePage title="You're all set" text="Your account is ready. You can book events now.">
        <ButtonLink href={next} fullLoad block>Continue</ButtonLink>
      </DonePage>
    );
  }

  return (
    <SplitLayout
      title="Finish setting up your account"
      lead={steps.length ? 'A few things to do before you can book events.' : 'One last thing.'}
      photo={JOIN_PHOTO_LOW}
    >
      <FormCard>
        {askPassword && (
          <Step title="Your password">
            <p>FastMatch set a password for you when you were added. You can keep using it, or choose your own.</p>
            <ButtonLink href={`/account/change-password?next=${encodeURIComponent(finishSetupHref(next))}`} block wrap>Choose my own password</ButtonLink>
            {passwordError && <FormError>{passwordError}</FormError>}
            <Button variant="secondary" onClick={keepPassword} disabled={keeping} loading={keeping} block>Keep this password</Button>
          </Step>
        )}
        {steps.includes('email') && (
          <Step title="Confirm your email address">
            <p>Click the link in the email we sent to <EmailText>{me.email}</EmailText>, or get a new one:</p>
            <ResendConfirmation />
          </Step>
        )}
        {steps.includes('mobile') && (me.mobile.trim() ? (
          <Step title="Confirm your mobile number">
            <p>We text a 6-digit code to <span className="whitespace-nowrap">{me.mobile}</span>.</p>
            <ButtonLink href={verifyMobileHref(afterMobile)} block>Confirm your mobile</ButtonLink>
          </Step>
        ) : (
          // Imported from the old site without one: added in the profile,
          // which then texts the code.
          <Step title="Add your mobile number">
            <p>Your account doesn&apos;t have a mobile number yet. Add one in your profile, and we&apos;ll text you a code to confirm it.</p>
            <ButtonLink href="/account/edit-profile" block wrap>Add your mobile number</ButtonLink>
          </Step>
        ))}
        {steps.includes('terms') && (
          <Step title={<>Accept our Terms &amp; Conditions</>}>
            <p>
              Please read our <Link href="/terms" className={linkClass}>Terms &amp; Conditions</Link> and{' '}
              <Link href="/privacy" className={linkClass}>Privacy Policy</Link>.
            </p>
            {termsError && <FormError>{termsError}</FormError>}
            <Button onClick={acceptTerms} disabled={accepting} loading={accepting} block wrap>I agree to the Terms &amp; Privacy Policy</Button>
          </Step>
        )}
        <a href={next} className={`${linkClass} tap-room self-center text-base`}>Skip for now</a>
      </FormCard>
    </SplitLayout>
  );
}

/** One thing to do, with what sorts it out. */
function Step({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Notice className="flex flex-col gap-3">
      <h2 className="text-title text-ink">{title}</h2>
      {children}
    </Notice>
  );
}

// useSearchParams() needs a Suspense boundary, or `next build` fails prerendering.
export default function FinishSetupPage() {
  return (
    <Suspense fallback={null}>
      <FinishSetupInner />
    </Suspense>
  );
}
