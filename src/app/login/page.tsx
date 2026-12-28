'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { SplitLayout, FormCard, FormTitle } from '@/components/site/layout';
import { Field, TextInput, PasswordInput, FormError, Notice } from '@/components/site/form';
import { Button, ButtonLink, linkClass } from '@/components/site/button';
import { safeNext } from '@/lib/safeNext';
import { finishSetupHref, isAdminPath } from '@/lib/accountSetup';
import { NETWORK_ERROR } from '@/lib/networkError';

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Set when the member was sent here mid-action (e.g. tapping "Book this
  // event" while logged out) so they land back where they were instead of a
  // generic events list. Only same-site paths are honoured — see next().
  const nextParam = searchParams.get('next');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  // A wrong email or password (not "too many attempts").
  const [wrongDetails, setWrongDetails] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setWrongDetails(false);
    setLoading(true);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setLoading(false);
    if (!res) { setError(NETWORK_ERROR); return; }
    if (!res.ok) {
      setError(data.error ?? 'Login failed.');
      setWrongDetails(res.status === 401 || res.status === 400);
      return;
    }
    // Admins land on the admin dashboard, not the member events list — an
    // explicit ?next= (e.g. bounced off /admin, or off a member page) still
    // wins, so they end up wherever they were actually headed.
    // Only a page on this site (src/lib/safeNext.ts), and an admin page only
    // for staff (Gil, or a franchisee): a member would just be told it's for staff.
    const isStaff = !!(data.isStaff ?? data.isAdmin);
    let dest = safeNext(nextParam, isStaff ? '/admin' : '/events', window.location.origin);
    if (!isStaff && isAdminPath(dest)) dest = '/events';
    // Something still to do before booking: say what, then carry on there.
    router.push(data.unfinished ? finishSetupHref(dest) : dest);
    router.refresh();
  }

  return (
    <SplitLayout
      eyebrow="Members"
      title="Welcome back"
      lead="Log in to book events, update your profile, or check your matches."
      photo={{
        src: '/photos/hero-speed-dating-row.jpg',
        alt: 'A man and a woman smiling at each other across a candlelit bar table, with more pairs talking in a row behind them',
        focus: 'object-[50%_30%]',
        children: <MatchesCard />,
      }}
    >
      <FormCard>
        <FormTitle>Log in</FormTitle>
        <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
          <Field label="Email">
            <TextInput type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" aside={<Link href="/forgot-password" className={`${linkClass} -my-3 inline-block py-3`}>Forgot password?</Link>}>
            <PasswordInput required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>

          {error && (
            <FormError>
              {error}
              {/* For everyone, so it gives nothing away about the address: an
                  account a friend set up has no password yet, and trying to
                  log in to one emails it a link to set one. */}
              {wrongDetails && (
                <span className="mt-1 block font-normal leading-normal text-ink-soft">
                  Booked in by a friend? Check your email for a link to set your password.
                </span>
              )}
            </FormError>
          )}

          <Button type="submit" disabled={loading} loading={loading} block>
            {loading ? 'Logging in…' : <>Log in<Icon name="arrow-right" size={20} strokeWidth={2.2} /></>}
          </Button>
        </form>

        {/* Old site passwords weren't carried over: members imported from it
            set a new one through "Forgot password?" (Gil, 9 Nov). */}
        <Notice>
          <p><strong className="text-ink">Members of our old site:</strong> use <Link href="/forgot-password" className={linkClass}>Forgot password</Link> the first time</p>
        </Notice>

        <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-line pt-[22px]">
          <p className="text-[17px] font-bold leading-[1.3] text-ink">New to FastMatch?</p>
          {/* Signing up from here comes back to the same page (an event they were booking, say). */}
          <ButtonLink href={nextParam ? `/register?next=${encodeURIComponent(nextParam)}` : '/register'} variant="secondary" size="card">Sign up for free</ButtonLink>
        </div>
      </FormCard>
    </SplitLayout>
  );
}

/** Over the photo's lower edge: what logging in is good for. */
function MatchesCard() {
  return (
    <div className="absolute bottom-4 left-4 flex w-[min(430px,calc(100%-32px))] items-center gap-3.5 rounded-photo bg-white py-3.5 pl-3.5 pr-[18px] shadow-float">
      <span aria-hidden="true" className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name="heart" size={24} strokeWidth={2} /></span>
      <div className="flex flex-col gap-[3px]">
        <p className="text-title text-ink">Matches after midnight</p>
        <p className="text-base leading-[1.4] text-ink-soft">If it&apos;s mutual, you both get each other&apos;s contact details.</p>
      </div>
    </div>
  );
}

// useSearchParams() forces client-side rendering, which Next requires to sit
// behind a Suspense boundary — without one, `next build` fails prerendering.
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
