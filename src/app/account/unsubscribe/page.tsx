'use client';

import { useEffect, useState } from 'react';
import { FormCard, SentCard, SplitLayout, LoadingNote } from '@/components/site/layout';
import { Button } from '@/components/site/button';
import { FormError } from '@/components/site/form';
import LoadFailed from '@/components/site/LoadFailed';
import { FEEDBACK_PHOTO } from '@/components/site/photos';
import SessionExpired from '@/components/site/SessionExpired';
import UnsubscribeChoice, { unsubscribeOutcome, type UnsubscribeResult } from '@/components/site/UnsubscribeChoice';

/**
 * "Event news and offers" on My account: unsubscribe (Gil's question first,
 * as from an email or text), or, for a member who isn't subscribed, opt back
 * in, which the unsubscribe page has always promised (Gil, Q15: members can
 * agree to opt-ins themselves).
 */
export default function EventNewsPage() {
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  // The site couldn't be reached: not the same as being logged out.
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [result, setResult] = useState<UnsubscribeResult | null>(null);
  const outcome = result && unsubscribeOutcome({ kind: 'account' }, result);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => (d?.member ? setSubscribed(!!d.member.marketingOptIn) : setNeedsLogin(true)))
      .catch(() => setLoadFailed(true));
  }, []);

  async function subscribe() {
    setError(null);
    setBusy(true);
    const res = await fetch('/api/account/subscribe', { method: 'POST' }).catch(() => null);
    setBusy(false);
    if (!res?.ok) { setError('That didn’t work. Please try again.'); return; }
    setJoined(true);
  }

  return (
    <SplitLayout title="Event news and offers" back={{ href: '/account', label: 'Back to my account' }} photo={FEEDBACK_PHOTO}>
      {outcome ? <SentCard title={outcome.title}><p>{outcome.text}</p></SentCard> : joined ? (
        <SentCard title="You're subscribed."><p>You&apos;ll hear about our upcoming events and offers by email and text.</p></SentCard>
      ) : (
        <FormCard>
          {loadFailed ? <LoadFailed /> : needsLogin ? <SessionExpired next="/account/unsubscribe" /> : subscribed === null ? (
            <LoadingNote>One moment…</LoadingNote>
          ) : subscribed ? (
            <UnsubscribeChoice mode={{ kind: 'account' }} onDone={setResult} />
          ) : (
            <>
              <p className="text-[17px] leading-[1.55] text-ink-soft">
                You&apos;re not getting our event news and offers at the moment. Would you like to hear about our upcoming events
                by email and text? You can unsubscribe any time.
              </p>
              {error && <FormError>{error}</FormError>}
              <Button onClick={subscribe} disabled={busy} loading={busy} block>{busy ? 'Subscribing…' : 'Subscribe'}</Button>
            </>
          )}
        </FormCard>
      )}
    </SplitLayout>
  );
}
