'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Container, Eyebrow, FormCard, FormTitle, SentCard, SplitLayout } from '@/components/site/layout';
import { Field, TextInput, TextArea, FormError } from '@/components/site/form';
import { Button, linkClass } from '@/components/site/button';
import Questions from '@/components/site/Questions';

const EMAIL = <a href="mailto:gil@fastmatch.com.au" className={linkClass}>gil@fastmatch.com.au</a>;
const EMPTY = { name: '', email: '', message: '' };

// The refund answer says what the Terms say: change them together.
const QUESTIONS = [
  {
    id: 'cancel', question: 'Can I cancel or change my booking?',
    answer: (
      <>
        Yes. Email us at least 7 days before the event and we&apos;ll refund your ticket, less a $5 administration fee.
        After that, you can ask to move to another event, up to 48 hours before the start. Later than that, or if you
        don&apos;t come, there are no refunds or transfers. See our <Link href="/terms" className={linkClass}>Terms &amp; Conditions</Link>.
      </>
    ),
  },
  { id: 'matches', question: 'When do I get my matches?', answer: "By email after midnight on the night of the event. They're also on your My Match History page." },
  { id: 'which-events', question: 'Which events can I book?', answer: "Any event that includes your age. You need to be 18 or over. The age range is on every event's page." },
  {
    id: 'friends', question: 'Can I bring a friend?',
    answer: "Yes. At some events you can add friends to your booking and get $10 off for each one, up to five women and five men. Each friend must be in the event's age range. At other events, your friend can book their own place.",
  },
];

/** Opens the question a "Quick answers" link leads to (the browser goes to it by itself). */
function openQuestion(id: string) {
  const question = document.getElementById(id);
  if (question instanceof HTMLDetailsElement) question.open = true;
}

export default function ContactPage() {
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  // Once sent, the page is much shorter: on a phone the thanks would be left
  // above the screen, with the questions in view.
  useEffect(() => {
    if (status === 'sent') document.getElementById('sent')?.scrollIntoView({ block: 'nearest' });
  }, [status]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    const res = await fetch('/api/contact-us', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    }).catch(() => null);

    // The response used to be discarded and "sent" shown unconditionally. A
    // rejected send — or no network at all — still told the visitor their
    // message was on its way while it had actually gone nowhere, and nobody
    // found out: not them, not Gil. Only claim it sent if it did.
    //
    // On failure the form is deliberately left filled in, so whatever they
    // typed is still there to retry or copy into an email.
    if (!res || !res.ok) {
      setStatus('error');
      return;
    }
    setStatus('sent');
  }

  return (
    <>
      <SplitLayout
        eyebrow="We're here to help"
        title="Contact FastMatch"
        largeTitle
        glow={false}
        lead={<>Questions about an event, your booking or your matches? Send us a message, or email {EMAIL}, and we&apos;ll get back to you.</>}
        intro={(
          <nav aria-labelledby="quick-answers" className="mt-1 flex flex-col gap-3">
            <p id="quick-answers" className="font-bold leading-[1.2] text-ink">Quick answers</p>
            <ul className="flex flex-col gap-2">
              {QUESTIONS.map(({ id, question }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={() => openQuestion(id)}
                    className="hover-card flex min-h-[58px] items-center gap-3.5 rounded-full border border-line bg-white py-2.5 pl-[18px] pr-3 font-bold leading-[1.3] text-ink focus-ring"
                  >
                    <span className="flex-1">{question}</span>
                    <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-lilac text-plum"><Icon name="arrow-right" size={18} strokeWidth={2.2} /></span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      >
        {status === 'sent' ? (
          <SentCard id="sent" title="Thanks, your message has been sent.">
            <Button type="button" variant="secondary" size="section" onClick={() => { setForm(EMPTY); setStatus('idle'); }}>Send another message</Button>
          </SentCard>
        ) : (
          <FormCard className="flex-1">
            <FormTitle note="All fields are required">Send a message</FormTitle>
            <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
              <Field label="Name">
                <TextInput required maxLength={100} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Email">
                <TextInput type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Field>
              <Field label="Message" hint="If it's about a booking, please include the event date.">
                <TextArea
                  required
                  maxLength={5000}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  rows={6}
                />
              </Field>
              {status === 'error' && (
                <FormError>
                  Sorry, we couldn&apos;t send your message just now. Please try again, or email us
                  directly at {EMAIL}.
                </FormError>
              )}
              <Button type="submit" size="section" disabled={status === 'sending'} loading={status === 'sending'} block>
                {status === 'sending' ? 'Sending…' : <>{status === 'error' ? 'Try again' : 'Send message'}<Icon name="arrow-right" size={20} strokeWidth={2.2} /></>}
              </Button>
            </form>
          </FormCard>
        )}
      </SplitLayout>

      <section aria-labelledby="questions-title" className="bg-white py-[clamp(64px,7vw,104px)]">
        <Container className="flex flex-wrap items-start gap-x-[clamp(40px,6vw,96px)] gap-y-8">
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 max-md:basis-full">
            <Eyebrow>Before you write</Eyebrow>
            <h2 id="questions-title" className="text-balance text-[clamp(32px,3.4vw,46px)] font-extrabold leading-[1.04] tracking-[-0.035em] text-ink">Common questions</h2>
            <p className="leading-[1.55] text-ink-soft">Can&apos;t see yours? Send us a message and we&apos;ll get back to you.</p>
          </div>
          <div className="min-w-0 flex-[2_1_560px] max-md:basis-full"><Questions name="contact-questions" items={QUESTIONS} /></div>
        </Container>
      </section>
    </>
  );
}
