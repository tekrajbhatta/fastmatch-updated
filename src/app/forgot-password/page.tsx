'use client';

import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { SplitLayout, FormCard, SentCard } from '@/components/site/layout';
import { Field, TextInput, FormError, Notice } from '@/components/site/form';
import { Button } from '@/components/site/button';
import { LOGIN_PHOTO } from '@/components/site/photos';
import { NETWORK_ERROR } from '@/lib/networkError';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  // The button used to give no sign it had been pressed while the email went.
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSending(true);
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    setSending(false);
    // No answer, or the server's own trouble (a restart): no link is on its way.
    if (!res || res.status >= 500) { setError(NETWORK_ERROR); return; }
    setSent(true);
  }

  // So a look-alike email asking for a password is easier to spot. The
  // address must match EMAIL_FROM_ADDRESS on the server.
  const senderNote = (
    <Notice>
      The email comes from FastMatch <span className="inline-block max-w-full"><span className="whitespace-nowrap">(no-reply@</span><wbr />mg.fastmatch.com.au).</span>{' '}
      <strong className="text-ink">We never ask for your password by email.</strong>
    </Notice>
  );

  return (
    <SplitLayout
      back={{ href: '/login', label: 'Back to log in' }}
      title="Reset your password"
      lead="Enter the email you registered with and we'll send a reset link."
      photo={LOGIN_PHOTO}
    >
      {sent ? (
        <SentCard title="Check your inbox.">
          <p>If that email is registered, a reset link is on its way.</p>
          {senderNote}
        </SentCard>
      ) : (
        <FormCard>
          <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
            <Field label="Email">
              <TextInput type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            {error && <FormError>{error}</FormError>}
            <Button type="submit" disabled={sending} loading={sending} block>Send reset link<Icon name="arrow-right" size={20} strokeWidth={2.2} /></Button>
          </form>
          {senderNote}
        </FormCard>
      )}
    </SplitLayout>
  );
}
