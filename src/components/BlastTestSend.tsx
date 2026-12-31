'use client';

import { useEffect, useId, useState, type InputHTMLAttributes } from 'react';
import { Button, Card, Input } from '@/components/ui';
import { FormError, FormSuccess } from '@/components/site/form';
import { NETWORK_ERROR } from '@/lib/networkError';

type Content = Partial<Record<'subject' | 'heading' | 'freeText' | 'eventDetailsText' | 'bookingLink' | 'photoUrl' | 'venueLogoUrl' | 'smsBody', string>>;

/**
 * "Send test email to" / "Send test SMS to", as on the old admin: a test email
 * goes to an email address and a test SMS to a mobile. Both are always
 * offered, whichever channels the blast itself uses (Gil). Pre-filled with the
 * logged-in admin's own details, and says what actually happened — including
 * the provider's reason if a send is refused.
 *
 * `content` (optional) is what's on screen, so an unsaved edit can be tested
 * before it's saved.
 */
export default function BlastTestSend({
  campaignId, content,
}: { campaignId: string | null; content?: Content }) {
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [busy, setBusy] = useState<'email' | 'sms' | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => {
      if (d?.member) { setEmail((v) => v || d.member.email || ''); setMobile((v) => v || d.member.mobile || ''); }
    }).catch(() => {});
  }, []);

  async function send(channel: 'email' | 'sms') {
    if (!campaignId) return;
    setBusy(channel);
    setResult(null);
    const res = await fetch(`/api/admin/campaigns/${campaignId}/test-send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(channel === 'email' ? { email, content } : { mobile, content }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(null);
    if (!res) setResult({ ok: false, text: NETWORK_ERROR });
    else if (res.ok) setResult({ ok: true, text: channel === 'email' ? data.email : data.sms });
    else setResult({ ok: false, text: data.errors?.join(' ') || data.error || 'The test couldn’t be sent. Please try again.' });
  }

  return (
    <Card>
      <h2 className="mb-4 text-h2-admin text-ink">Send a test</h2>
      {!campaignId && <p className="mb-4 leading-[1.45] text-ink-soft">Save the blast first, then send yourself a test.</p>}
      <div className="flex flex-col gap-[18px]">
        <TestRow label="Send test email to" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com"
          button="Send test email" sending={busy === 'email'} disabled={!campaignId || !email.trim() || busy !== null} onSend={() => send('email')} />
        <TestRow label="Send test SMS to" type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="04XX XXX XXX"
          button="Send test SMS" sending={busy === 'sms'} disabled={!campaignId || !mobile.trim() || busy !== null} onSend={() => send('sms')} />
      </div>
      {result && (result.ok ? <FormSuccess className="mt-5">{result.text}</FormSuccess> : <FormError className="mt-5">{result.text}</FormError>)}
    </Card>
  );
}

/** Where to, and its button beside it (under it on a phone). */
function TestRow({ label, button, sending, disabled, onSend, ...box }: InputHTMLAttributes<HTMLInputElement> & { label: string; button: string; sending: boolean; onSend: () => void }) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-end gap-2.5">
      <div className="flex min-w-0 flex-[1_1_230px] flex-col gap-2">
        <label htmlFor={id} className="font-bold leading-[1.2] text-ink">{label}</label>
        <Input id={id} {...box} />
      </div>
      <Button type="button" variant="helper" onClick={onSend} disabled={disabled} loading={sending} className="max-sm:w-full">{sending ? 'Sending…' : button}</Button>
    </div>
  );
}
