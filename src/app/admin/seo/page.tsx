'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Button, Card, Loader, TitleRow } from '@/components/ui';
import { FormError } from '@/components/site/form';
import LoadFailed from '@/components/site/LoadFailed';
import SeoInputs, { type SeoForm } from '@/components/SeoInputs';
import { NETWORK_ERROR } from '@/lib/networkError';
import { PAGE_SEO, PAGE_KEYS, type PageKey, type SeoFields } from '@/lib/seo';

const toForm = (s?: Partial<SeoFields>): SeoForm => ({ metaTitle: s?.metaTitle ?? '', metaDescription: s?.metaDescription ?? '', keywords: s?.keywords ?? '' });

/** How the public pages show in Google (Dec 2026). An event's own is on its edit form. */
export default function SeoPage() {
  const [saved, setSaved] = useState<Record<string, SeoFields> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch('/api/admin/seo').then((r) => (r.ok ? r.json() : Promise.reject())).then(setSaved).catch(() => setFailed(true));
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <TitleRow title="SEO" help="How the public pages show in Google and in shared links. A blank box uses the wording shown in grey. Google can take days or weeks to show a change. Each event has its own SEO section on its edit page." />
      {failed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
        : !saved ? <Loader />
        : PAGE_KEYS.map((key) => <PageCard key={key} pageKey={key} initial={toForm(saved[key])} />)}
    </div>
  );
}

function PageCard({ pageKey, initial }: { pageKey: PageKey; initial: SeoForm }) {
  const page = PAGE_SEO[pageKey];
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatus('saving'); setError(null); setErrors({});
    const res = await fetch('/api/admin/seo', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pageKey, ...form }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data) { setStatus('idle'); setErrors(data?.fieldErrors ?? {}); setError(data?.error ?? NETWORK_ERROR); return; }
    setForm(toForm(data));
    setStatus('saved');
  }

  return (
    <Card>
      <form onSubmit={handleSave} aria-label={page.label}>
        <h2 className="text-h2-admin text-ink">{page.label}</h2>
        <p className="mb-4 mt-0.5 break-words text-ink-soft">{page.path}</p>
        <SeoInputs wide value={form} blank={page} errors={errors} onChange={(patch) => { setForm((f) => ({ ...f, ...patch })); setStatus('idle'); }} />
        {error && <FormError className="mb-4">{error}</FormError>}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={status === 'saving'} loading={status === 'saving'}>{status === 'saving' ? 'Saving…' : 'Save'}</Button>
          <span role="status" className="inline-flex items-center gap-2 font-bold text-ink">
            {status === 'saved' && (
              <>
                <span aria-hidden="true" className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name="check" size={14} strokeWidth={2.6} /></span>
                Saved
              </>
            )}
          </span>
        </div>
      </form>
    </Card>
  );
}
