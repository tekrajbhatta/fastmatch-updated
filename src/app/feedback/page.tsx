'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { FormCard, FormTitle, SentCard, SplitLayout } from '@/components/site/layout';
import { Button, linkClass } from '@/components/site/button';
import { Field, FormError, Notice, SelectInput, TextArea } from '@/components/site/form';
import { FEEDBACK_PHOTO } from '@/components/site/photos';
import { formatEventForViewer } from '@/lib/timezone';
import SessionExpired from '@/components/site/SessionExpired';

interface FeedbackEvent { id: string; name: string; startsAt: string; venue: { name: string }; city: { name: string } }

/** The old site's Feedback page: pick an event (or a general comment), write, send to Gil. */
export default function FeedbackPage() {
  const [events, setEvents] = useState<FeedbackEvent[]>([]);
  const [eventId, setEventId] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);

  useEffect(() => {
    fetch('/api/feedback').then((r) => r.json()).then((d) => setEvents(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  // Once sent, the page is shorter: on a phone the thanks could be left above the screen.
  useEffect(() => {
    if (status === 'sent') document.getElementById('sent')?.scrollIntoView({ block: 'nearest' });
  }, [status]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus('sending');
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: eventId || undefined, message }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    // Logged out since the page opened: say so, rather than "Not authenticated".
    if (res?.status === 401) { setStatus('idle'); setNeedsLogin(true); return; }
    // Only claim it's sent if it was — and on failure keep what they wrote.
    if (!res?.ok) {
      setStatus('idle');
      setError(typeof data.error === 'string' ? data.error : "Sorry, we couldn't send your feedback just now. Please try again.");
      return;
    }
    setStatus('sent');
  }

  return (
    <SplitLayout
      eyebrow="We're listening"
      title="Feedback"
      lead={<>At FastMatch we want to give you the best event experience possible, so we&apos;re always keen to hear your feedback.</>}
      intro={(
        <Notice icon="mail">
          <strong className="text-ink">Need a reply?</strong> <Link href="/contact" className={linkClass}>Contact us</Link> and we&apos;ll get back to you.
        </Notice>
      )}
      photo={FEEDBACK_PHOTO}
    >
      {needsLogin ? (
        <FormCard><SessionExpired next="/feedback" /></FormCard>
      ) : status === 'sent' ? (
        <SentCard id="sent" title="Thanks, your feedback has been sent to the FastMatch team.">
          <Button type="button" variant="secondary" size="section" onClick={() => { setMessage(''); setEventId(''); setStatus('idle'); }}>Send more feedback</Button>
        </SentCard>
      ) : (
        <FormCard className="flex-1">
          <FormTitle>Tell us what you think</FormTitle>
          <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-[22px]">
            <Field label="My feedback is about the event">
              <SelectInput value={eventId} onChange={(e) => setEventId(e.target.value)}>
                <option value="">None (general comment)</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {formatEventForViewer(ev.startsAt, ev.city.name).dateWithYear}: {ev.name} at {ev.venue.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Your feedback" className="flex-1">
              <TextArea
                required
                rows={8}
                maxLength={5000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-[220px] flex-1"
              />
            </Field>
            {error && <FormError>{error}</FormError>}
            <Button type="submit" disabled={status === 'sending' || !message.trim()} loading={status === 'sending'} block>
              {status === 'sending' ? 'Sending…' : <>Send feedback<Icon name="arrow-right" size={20} strokeWidth={2.2} /></>}
            </Button>
          </form>
        </FormCard>
      )}
    </SplitLayout>
  );
}
