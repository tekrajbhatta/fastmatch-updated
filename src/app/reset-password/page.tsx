'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { DonePage, SplitLayout, FormCard, LoadingNote, SentCard } from '@/components/site/layout';
import { Field, PasswordInput, FormError } from '@/components/site/form';
import { Button, ButtonLink } from '@/components/site/button';
import LoadFailed from '@/components/site/LoadFailed';
import { LOGIN_PHOTO } from '@/components/site/photos';
import { NETWORK_ERROR } from '@/lib/networkError';

function ResetPasswordInner() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token') ?? '';
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  // The link is checked before the form is shown: a missing, expired or used
  // link used to show the form, and only said so after a password was typed.
  const [status, setStatus] = useState<'checking' | 'unreachable' | 'bad-link' | 'idle' | 'saving' | 'done'>(token ? 'checking' : 'bad-link');
  const [linkProblem, setLinkProblem] = useState<string>(token ? '' : 'This link is incomplete. Please open the link in your email again, or ask for a new one.');

  useEffect(() => {
    if (!token) return;
    fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        if (r.ok) { setStatus('idle'); return; }
        const data = await r.json().catch(() => ({}));
        setLinkProblem(typeof data.error === 'string' ? data.error : 'This link may have expired.');
        setStatus('bad-link');
        // An account a friend set up finishes on the welcome form instead.
        if (typeof data.finishSetupUrl === 'string' && data.finishSetupUrl.startsWith('/set-password?')) {
          setTimeout(() => router.push(data.finishSetupUrl), 1500);
        }
      })
      .catch(() => setStatus('unreachable'));
  }, [token, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus('saving');
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    }).catch(() => null);
    if (!res) { setError(NETWORK_ERROR); setStatus('idle'); return; }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? 'This link may have expired.');
      setStatus('idle');
      // An account a friend set up finishes on the welcome form instead.
      if (typeof data.finishSetupUrl === 'string' && data.finishSetupUrl.startsWith('/set-password?')) {
        setTimeout(() => router.push(data.finishSetupUrl), 1500);
      }
      return;
    }
    setStatus('done');
    setTimeout(() => router.push('/login'), 1500);
  }

  // An account still to be set up is on its way to the welcome form: no need for a new link.
  const goingToSetUp = status === 'bad-link' && linkProblem.startsWith('Your account still needs setting up');

  if (status === 'bad-link' && !goingToSetUp) {
    return (
      <DonePage problem title="This link didn't work" text={linkProblem}>
        <ButtonLink href="/forgot-password" block>Get a new link</ButtonLink>
      </DonePage>
    );
  }

  return (
    <SplitLayout title="Set a new password" back={{ href: '/login', label: 'Back to log in' }} photo={LOGIN_PHOTO}>
      {status === 'done' ? (
        <SentCard title="Password set.">
          <p>Redirecting to login…</p>
        </SentCard>
      ) : (
        <FormCard>
          {goingToSetUp ? (
            <LoadingNote>{linkProblem}</LoadingNote>
          ) : status === 'checking' ? (
            <LoadingNote>Checking your link…</LoadingNote>
          ) : status === 'unreachable' ? (
            <LoadFailed />
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
              <Field label="New password" hint="At least 8 characters.">
                <PasswordInput required minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </Field>
              {error && <FormError>{error}</FormError>}
              <Button type="submit" disabled={status === 'saving'} loading={status === 'saving'} block>
                {status === 'saving' ? 'Saving…' : <>Save new password<Icon name="arrow-right" size={20} strokeWidth={2.2} /></>}
              </Button>
            </form>
          )}
        </FormCard>
      )}
    </SplitLayout>
  );
}

// useSearchParams() forces this into client-side rendering, which Next
// requires to sit behind a Suspense boundary — without one, `next build`
// fails while prerendering this page.
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordInner />
    </Suspense>
  );
}
