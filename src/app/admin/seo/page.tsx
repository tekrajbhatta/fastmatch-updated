'use client';

import { useState, useEffect } from 'react';
import { Button, Card, Loader } from '@/components/ui';
import SeoInputs, { type SeoForm } from '@/components/SeoInputs';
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
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-2xl font-extrabold text-ink">SEO</h1>
      <p className="mb-6 text-sm text-ink/60">
        How the public pages show in Google and in shared links. A blank box uses the wording shown in grey. Google can take days or weeks to show a change.
        Each event has its own SEO section on its edit page.
      </p>
      {failed && <p role="alert" className="text-sm font-medium text-coral">The SEO wording couldn&apos;t be loaded. Please refresh the page.</p>}
      {!saved && !failed && <Loader />}
      {saved && <div className="space-y-4">{PAGE_KEYS.map((key) => <PageCard key={key} pageKey={key} initial={toForm(saved[key])} />)}</div>}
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
    if (!res?.ok) { setStatus('idle'); setErrors(data?.fieldErrors ?? {}); setError(data?.error ?? 'Could not save. Check your connection and try again.'); return; }
    setForm(toForm(data));
    setStatus('saved');
  }

  return (
    <Card>
      <form onSubmit={handleSave} aria-label={page.label}>
        <h2 className="text-base font-extrabold text-ink">{page.label}</h2>
        <p className="mb-4 text-xs text-ink/50">{page.path}</p>
        <SeoInputs value={form} blank={page} errors={errors} onChange={(patch) => { setForm((f) => ({ ...f, ...patch })); setStatus('idle'); }} />
        {error && <p role="alert" className="mb-3 text-sm font-medium text-coral">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={status === 'saving'} loading={status === 'saving'}>{status === 'saving' ? 'Saving…' : 'Save'}</Button>
          {status === 'saved' && <span role="status" className="text-sm font-bold text-green-dark">Saved</span>}
        </div>
      </form>
    </Card>
  );
}
