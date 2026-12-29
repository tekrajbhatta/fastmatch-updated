'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Field, Input, Select, Button, BackLink, TitleRow, FORM_PANEL } from '@/components/ui';
import { FormError } from '@/components/site/form';
import BlastFields from '@/components/BlastFields';
import { NETWORK_ERROR } from '@/lib/networkError';
import { openAfresh } from '@/lib/openAfresh';

interface Template {
  id: string; title: string; subject: string | null; heading: string | null;
  freeText: string | null; eventDetailsText: string | null; bookingLink: string | null;
  photoUrl: string | null; smsBody: string | null;
}

function NewBlastInner() {
  const params = useSearchParams();

  const [templates, setTemplates] = useState<Template[]>([]);
  const [templateId, setTemplateId] = useState('');

  const [form, setForm] = useState({
    title: '', sendEmail: true, sendSms: false,
    subject: params.get('subject') ?? '',
    heading: params.get('heading') ?? '',
    freeText: '', eventDetailsText: params.get('eventDetails') ?? '',
    bookingLink: params.get('bookingLink') ?? '',
    photoUrl: '',
    venueLogoUrl: '',
    smsBody: '',
    ignorePreference: false, automated: false,
    excludeBooked: false, excludeBookedEventId: null as string | null,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Without the list a blast can still be started blank.
    fetch('/api/admin/campaign-templates').then((r) => r.json()).then((t) => setTemplates(Array.isArray(t) ? t : [])).catch(() => {});
  }, []);

  // Pre-fill the title from subject the first time query params arrive
  // (e.g. arriving here via "Create blast for this event")
  useEffect(() => {
    if (params.get('subject') && !form.title) {
      setForm((f) => ({ ...f, title: params.get('subject') ?? '' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Selecting a template copies its content into THIS blast's own editable
  // fields — not a live reference. Only fills fields that are still empty,
  // so it won't clobber anything already typed (e.g. from the "Create blast
  // for this event" query params above).
  function applyTemplate(id: string) {
    setTemplateId(id);
    if (!id) return;
    const t = templates.find((tpl) => tpl.id === id);
    if (!t) return;
    setForm((f) => ({
      ...f,
      subject: f.subject || t.subject || '',
      heading: f.heading || t.heading || '',
      freeText: f.freeText || t.freeText || '',
      eventDetailsText: f.eventDetailsText || t.eventDetailsText || '',
      bookingLink: f.bookingLink || t.bookingLink || '',
      photoUrl: f.photoUrl || t.photoUrl || '',
      smsBody: f.smsBody || t.smsBody || '',
    }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch('/api/admin/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, templateId: templateId || undefined, filter: {} }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res) { setSaving(false); setError(NETWORK_ERROR); return; }
    if (!res.ok) {
      setSaving(false);
      setError(typeof data.error === 'string' ? data.error : 'Please check the required fields.');
      return;
    }
    // Saving lands on the Preview tab, not straight into member selection —
    // matches the requested flow: create -> save -> preview -> edit as
    // needed -> filter members -> preview final time -> send.
    openAfresh(`/admin/blasts/${data.id}`);
  }

  const from = params.get('fromEvent');

  return (
    <div className="flex flex-col gap-6">
      {/* Opened from an event's "Create blast for this event", it goes back
          to that event; otherwise to the blasts list. */}
      <BackLink href={from ? `/admin/events/${from}` : '/admin/blasts'} className="!-mb-2.5">{from ? 'Back to event' : 'Back to blasts'}</BackLink>
      <TitleRow title="Create blast" help="Reusable: you can send it more than once, to different filtered lists, until you stop re-using it." />

      <form onSubmit={handleSave} className={FORM_PANEL}>
        <div className="grid gap-x-11 lg:grid-cols-2">
          <Field label="Title"><Input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} /></Field>
          <Field label="Blast template">
            <Select value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
              <option value="">(None, start blank)</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </Select>
            {templateId && (
              <p className="mt-2 leading-[1.45] text-ink-soft">
                Content copied in below. Edit freely: this blast has its own independent copy and won&apos;t affect the template or any other blast.
              </p>
            )}
          </Field>
        </div>
        <BlastFields value={form} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
        {error && <FormError className="mb-4 mt-2">{error}</FormError>}
        <div className="mt-2 border-t border-line pt-5">
          <Button type="submit" disabled={saving} loading={saving} className="max-sm:w-full">{saving ? 'Saving…' : 'Save blast & preview'}</Button>
        </div>
      </form>
    </div>
  );
}

// useSearchParams() (used here to pre-fill from an event's details) forces
// client-side rendering, which Next requires to sit behind a Suspense
// boundary — without one, `next build` fails prerendering this page.
export default function NewBlastPage() {
  return (
    <Suspense fallback={null}>
      <NewBlastInner />
    </Suspense>
  );
}
