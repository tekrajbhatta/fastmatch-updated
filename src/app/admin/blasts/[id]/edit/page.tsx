'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Field, Input, Button, Loader, BackLink, TitleRow, FORM_PANEL } from '@/components/ui';
import Gone from '@/components/admin/Gone';
import BlastFields, { blastContentFrom, type BlastContent } from '@/components/BlastFields';
import { FormError, Notice } from '@/components/site/form';
import { NETWORK_ERROR } from '@/lib/networkError';
import { openAfresh } from '@/lib/openAfresh';

export default function EditBlastPage() {
  const { id } = useParams<{ id: string }>();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState<BlastContent | null>(null);
  const [hasBeenSent, setHasBeenSent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gone, setGone] = useState<'missing' | 'unreachable' | null>(null);

  useEffect(() => {
    fetch(`/api/admin/campaigns/${id}`).then(async (r) => {
      if (r.status === 404) { setGone('missing'); return; }
      if (!r.ok) throw new Error(`${r.status}`);
      const c = await r.json();
      setTitle(c.title);
      setContent(blastContentFrom(c));
      setHasBeenSent(!!c.hasBeenSent);
    }).catch(() => setGone('unreachable'));
  }, [id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!content) return;
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/admin/campaigns/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, ...content }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res) { setSaving(false); setError(NETWORK_ERROR); return; }
    if (!res.ok) { setSaving(false); setError(typeof data.error === 'string' ? data.error : 'Please check the blast details.'); return; }
    openAfresh(`/admin/blasts/${id}`);
  }

  if (!content) return gone ? <Gone what="blast" why={gone} /> : <Loader label="Loading blast…" />;
  const noChannel = !content.sendEmail && !content.sendSms;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/admin/blasts/${id}`} className="!-mb-2.5">Back to blast</BackLink>
      <TitleRow title="Edit blast" />
      {hasBeenSent && (
        <Notice>
          <strong className="text-ink">This blast has been sent before.</strong> Your changes apply to its next send. To keep this version as it is, use Duplicate instead.
        </Notice>
      )}
      <form onSubmit={handleSave} className={FORM_PANEL}>
        <Field label="Title" className="lg:max-w-[calc(50%-22px)]"><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <BlastFields value={content} onChange={(patch) => setContent((c) => (c ? { ...c, ...patch } : c))} />
        {error && <FormError className="mb-4 mt-2">{error}</FormError>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 mt-2 border-t border-line pt-5">
          <Button type="submit" disabled={saving || noChannel} loading={saving} className="max-sm:w-full">{saving ? 'Saving…' : 'Save changes'}</Button>
          {noChannel && <p className="text-ink-soft">Tick Send Email and/or Send SMS.</p>}
        </div>
      </form>
    </div>
  );
}
