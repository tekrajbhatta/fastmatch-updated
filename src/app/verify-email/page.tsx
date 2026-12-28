'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { DonePage, LoadingNote, MessagePage } from '@/components/site/layout';
import { Button, ButtonLink, linkClass } from '@/components/site/button';
import ResendConfirmation from '@/components/ResendConfirmation';
import { NETWORK_ERROR } from '@/lib/networkError';

// Landing page for the link in the welcome/verification email
// (`${APP_URL}/verify-email?token=...`). The API route existed but this page
// didn't, so the emailed link 404'd and members could never verify.

function VerifyEmailInner() {
  const token = useSearchParams().get('token');
  const [state, setState] = useState<'verifying' | 'done' | 'error' | 'unreachable'>('verifying');
  const [error, setError] = useState('This link is invalid or has expired.');
  // Set when the link was for a new address from My Account.
  const [changedTo, setChangedTo] = useState<string | null>(null);
  // For a link that didn't work: a signed-in member still unconfirmed can get
  // a new one here; anyone else logs in first.
  const [canResend, setCanResend] = useState(false);
  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => setCanResend(!!d.member && !d.member.emailVerified)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) {
      setState('error');
      setError('This link is missing its verification code. Use the full link from your email.');
      return;
    }
    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const data = await r.json().catch(() => null);
        if (r.ok) {
          if (data?.changedTo) setChangedTo(data.changedTo);
          return setState('done');
        }
        // Every refusal comes with its reason. Without one it isn't the
        // site's answer (it's restarting), and says nothing about the link.
        if (!data?.error) return setState('unreachable');
        setError(data.error);
        setState('error');
      })
      .catch(() => setState('unreachable'));
  }, [token]);

  if (state === 'verifying') {
    return (
      <MessagePage>
        <h1 className="text-panel text-balance text-ink">Email verification</h1>
        <LoadingNote className="justify-center">Verifying your email…</LoadingNote>
      </MessagePage>
    );
  }

  // The link may be fine: it's never blamed for a lost connection.
  if (state === 'unreachable') {
    return (
      <DonePage problem title="We couldn't confirm your email" text={NETWORK_ERROR}>
        <Button type="button" onClick={() => window.location.reload()} block>Try again</Button>
      </DonePage>
    );
  }

  if (state === 'error') {
    return (
      <DonePage problem title="We couldn't confirm your email" text={error}>
        {canResend
          ? <ResendConfirmation />
          : <ButtonLink href="/login?next=%2Faccount" block wrap>Log in to get a new link</ButtonLink>}
      </DonePage>
    );
  }

  if (changedTo) {
    return (
      <DonePage
        title={<>Your email address is now <span className="mt-1 block text-title">{changedTo}</span></>}
        text="It's confirmed, and it's the address to log in with from now on."
      >
        <ButtonLink href="/account" block>My account</ButtonLink>
      </DonePage>
    );
  }

  return (
    <DonePage
      title="Your email is verified."
      text="If you haven't already, enter the 6-digit code we texted you. Both steps are needed before you can book an event."
    >
      <ButtonLink href="/verify-mobile" block>Enter SMS code</ButtonLink>
      <Link href="/events" className={`${linkClass} self-center text-base`}>Browse events</Link>
    </DonePage>
  );
}

export default function VerifyEmailPage() {
  // useSearchParams requires a Suspense boundary during prerender
  return (
    <Suspense fallback={null}>
      <VerifyEmailInner />
    </Suspense>
  );
}
