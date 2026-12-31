'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Field, Input, Select, Button, Card, Loader, TableCard, TitleRow, FORM_PANEL } from '@/components/ui';
import { DatedBadge, EDITING, EditingPill, openRow } from '@/components/admin/listLook';
import { wordButtonClass } from '@/components/site/button';
import { FormError } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import Modal, { ModalActions } from '@/components/Modal';
import { NETWORK_ERROR } from '@/lib/networkError';
import { useNarrowerThan } from '@/lib/useMediaQuery';
import { discountDay, formatDiscountDay, discountStatus } from '@/lib/discountDates';
import { formatPrice } from '@/lib/price';
import { countOf } from '@/lib/plural';

/**
 * Affiliates (Gil, Nov): partners who promote our events. Each promotion is
 * a code their customers type when booking: it gives the discount, and every
 * booking made with it earns the affiliate its commission, a % of the
 * event's cost (src/lib/affiliates.ts). The commissions are in Reports,
 * "Commissions due to affiliates".
 */

interface Promotion {
  id: string; code: string; type: 'PERCENT_OFF' | 'FIXED_REDUCTION'; amount: string | null;
  validFrom: string; validTo: string; usedCount: number;
  affiliate: { id: string; name: string }; commissionPercent: string;
  /** Paid bookings that earned a commission, and the total. */
  bookings: number; commission: number;
}

const emptyForm = { affiliateName: '', commissionPercent: '', code: '', type: 'PERCENT_OFF', amount: '', validFrom: '', validTo: '' };
type Form = typeof emptyForm;

const percent = (v: string | number) => `${Number(v).toString()}%`;

export default function AdminAffiliatesPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [names, setNames] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  // The promotion being changed; null for a new one (or a copy).
  const [editing, setEditing] = useState<string | null>(null);
  const [copyOf, setCopyOf] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // "Delete promotion" asks first; what goes wrong is said there.
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const asCards = useNarrowerThan(1080);

  function load() {
    fetch('/api/admin/affiliates').then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      const d = await r.json();
      setPromotions(Array.isArray(d.promotions) ? d.promotions : []);
      setNames(Array.isArray(d.affiliates) ? d.affiliates.map((a: { name: string }) => a.name) : []);
      setLoaded(true);
    }).catch(() => setLoadFailed(true));
  }
  useEffect(() => { load(); }, []);

  const open = (next: Form, id: string | null, copy: string | null = null) => {
    setEditing(id); setCopyOf(copy); setForm(next); setError(null); setShowForm(true);
    // The form opens above the list: bring it into view.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const formOf = (p: Promotion): Form => ({
    affiliateName: p.affiliate.name, commissionPercent: Number(p.commissionPercent).toString(), code: p.code, type: p.type,
    amount: p.amount == null ? '' : Number(p.amount).toString(), validFrom: discountDay(p.validFrom), validTo: discountDay(p.validTo),
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload = {
      ...form,
      commissionPercent: form.commissionPercent === '' ? undefined : Number(form.commissionPercent),
      amount: form.amount === '' ? null : Number(form.amount),
    };
    const res = await fetch(editing ? `/api/admin/affiliates/${editing}` : '/api/admin/affiliates', {
      method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res) { setError(NETWORK_ERROR); return; }
    if (!res.ok) { setError(typeof data.error === 'string' ? data.error : 'Please check the promotion’s details.'); return; }
    setShowForm(false);
    load();
  }

  async function remove() {
    setDeleteError(null);
    setDeleting(true);
    const res = await fetch(`/api/admin/affiliates/${editing}`, { method: 'DELETE' }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setDeleting(false);
    if (!res) { setDeleteError(NETWORK_ERROR); return; }
    if (!res.ok) { setDeleteError(typeof data.error === 'string' ? data.error : 'Could not delete this promotion.'); return; }
    setAsking(false);
    setShowForm(false);
    load();
  }

  const current = promotions.find((p) => p.id === editing);
  const isEditing = (p: Promotion) => showForm && editing === p.id;
  const off = (p: Promotion) => (p.type === 'PERCENT_OFF' ? `${percent(p.amount ?? 0)} off` : `${formatPrice(p.amount ?? 0)} off`);
  const days = (p: Promotion) => `${formatDiscountDay(p.validFrom)} to ${formatDiscountDay(p.validTo)}`;
  const status = (p: Promotion) => <DatedBadge status={discountStatus(p)} from={formatDiscountDay(p.validFrom)} ended="Ended" />;
  const action = (p: Promotion) => (isEditing(p) ? <EditingPill />
    : <button type="button" onClick={() => open(formOf(p), p.id)} className={wordButtonClass()}>Edit<span className="sr-only"> {p.affiliate.name} {p.code}</span></button>);

  return (
    <div className="flex flex-col gap-6">
      <TitleRow
        title="Affiliates"
        help={<>Partners who promote our events. Their customers book with the promotion’s code and get its discount, and each booking made with it earns the affiliate their commission: a % of the event’s cost. See them in Reports, “Commissions due to affiliates”.</>}
      >
        <Button type="button" onClick={() => open(emptyForm, null)}><Icon name="plus" size={19} strokeWidth={2.3} />New promotion</Button>
      </TitleRow>

      {showForm && (
        <form onSubmit={save} aria-labelledby="promotion-title" className={FORM_PANEL}>
          <h2 id="promotion-title" className="mb-4 break-words text-step text-ink">
            {editing ? `Promotion ${current?.code ?? form.code}` : copyOf ? `New promotion (a copy of ${copyOf})` : 'New promotion'}
          </h2>
          <div className="grid grid-cols-1 gap-x-11 lg:grid-cols-2">
            <div className="min-w-0">
              <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                <Field label="Name of affiliate">
                  <Input required list="affiliate-names" value={form.affiliateName} placeholder="e.g. RSVP" onChange={(e) => setForm({ ...form, affiliateName: e.target.value })} />
                  <datalist id="affiliate-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
                </Field>
                <Field label="Affiliate commission (%)">
                  <Input type="number" required min={0.01} max={100} step="any" placeholder="e.g. 20" value={form.commissionPercent}
                    onChange={(e) => setForm({ ...form, commissionPercent: e.target.value })} />
                </Field>
              </div>
              <p className="-mt-1.5 mb-4 leading-[1.45] text-ink-soft">
                The commission is this % of the event’s cost, once for each booking made with the code (20% of a $50 event is $10).
                Bookings already made keep the % they were made with.
              </p>
            </div>
            <div className="min-w-0">
              <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                <Field label="Affiliate code" className="sm:col-span-2 sm:max-w-[calc(50%-8px)]">
                  <Input required value={form.code} placeholder="e.g. RSVP10" onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
                </Field>
                <Field label="Affiliate discount">
                  <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="PERCENT_OFF">Percentage off</option>
                    <option value="FIXED_REDUCTION">Dollar off</option>
                  </Select>
                </Field>
                <Field label={form.type === 'PERCENT_OFF' ? 'Discount (% off, 1 to 100)' : 'Discount ($ off)'}>
                  <Input type="number" required min={form.type === 'PERCENT_OFF' ? 1 : 0.01} max={form.type === 'PERCENT_OFF' ? 100 : undefined} step="any"
                    value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-x-4 min-[375px]:grid-cols-2">
                <Field label="Promotion from"><Input type="date" required className="max-sm:!px-2.5" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} /></Field>
                <Field label="Promotion till"><Input type="date" required className="max-sm:!px-2.5" value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} /></Field>
              </div>
              <p className="-mt-1.5 mb-4 leading-[1.45] text-ink-soft">
                From 12:00 am on the first day to 11:59 pm on the last, Sydney time. It works for every event, once per member, like any discount code.
              </p>
            </div>
          </div>
          {error && <FormError className="mb-5">{error}</FormError>}
          <div className="flex flex-wrap gap-2.5 border-t border-line pt-5 max-sm:[&>*]:flex-auto">
            <Button type="submit" disabled={saving} loading={saving}>{saving ? 'Saving…' : 'Save promotion'}</Button>
            {editing && <Button type="button" variant="ghost" onClick={() => open({ ...form, code: '' }, null, form.code)}>Duplicate promotion</Button>}
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            {editing && <Button type="button" variant="danger" onClick={() => { setDeleteError(null); setAsking(true); }} className="sm:ml-auto">Delete promotion</Button>}
          </div>
          {editing && (
            <p className="mt-4 leading-[1.45] text-ink-soft">
              “Duplicate promotion” opens a new promotion with the same details, for you to give a new code. A promotion that
              has been used can’t be deleted: change its “Promotion till” date to stop it.
            </p>
          )}
        </form>
      )}

      {asking && current && (
        <Modal title="Delete this promotion?" onClose={() => setAsking(false)} busy={deleting}>
          <p className="break-words leading-[1.55] text-ink-soft">Delete the promotion <strong className="text-ink">{current.code}</strong>? This can’t be undone.</p>
          {deleteError && <FormError className="mt-4">{deleteError}</FormError>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setAsking(false)} disabled={deleting}>Cancel</Button>
            <Button type="button" variant="dangerSolid" onClick={remove} disabled={deleting} loading={deleting}>Yes, delete</Button>
          </ModalActions>
        </Modal>
      )}

      {loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
        : !loaded ? <Loader label="Loading affiliates…" />
        : promotions.length === 0 ? !showForm && <NothingHere title="No promotions yet">Press “New promotion” to add one.</NothingHere>
        : asCards ? (
          <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {promotions.map((p) => (
              <li key={p.id} onClick={openRow} className={`flex cursor-pointer flex-col gap-1 rounded-admin border border-line p-4 leading-[1.45] text-ink-soft shadow-flat transition-colors hover:bg-mist ${isEditing(p) ? EDITING : 'bg-white'}`}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 break-words text-title text-ink">{p.affiliate.name} <span className="font-bold text-violet">{p.code}</span></h2>
                  {status(p)}
                </div>
                <p>{off(p)} · {percent(p.commissionPercent)} commission</p>
                <p>{days(p)}</p>
                <p>{countOf(p.bookings, 'booking', 'bookings')}{p.bookings > 0 ? ` · ${formatPrice(p.commission)} commission` : ''}</p>
                <div className="-ml-2 mt-auto flex pt-1">{action(p)}</div>
              </li>
            ))}
          </ul>
        ) : (
          <TableCard>
            <table className="admin-table" aria-label="Promotions">
              <thead>
                <tr>
                  <th scope="col">Affiliate</th>
                  <th scope="col" className="w-[14%]">Code</th>
                  <th scope="col" className="w-[11%]">Discount</th>
                  <th scope="col" className="w-[10%]">Commission</th>
                  <th scope="col" className="w-[17%]">Promotion</th>
                  <th scope="col" className="w-[15%]">Bookings</th>
                  <th scope="col" className="w-[13%]">Status</th>
                  <th scope="col" className="w-[8%] text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {promotions.map((p) => (
                  <tr key={p.id} onClick={openRow} className={`cursor-pointer transition-colors hover:bg-mist ${isEditing(p) ? 'bg-row-confirmed' : ''}`}>
                    <th scope="row" className={isEditing(p) ? EDITING : ''}><span className="font-bold text-ink [overflow-wrap:anywhere]">{p.affiliate.name}</span></th>
                    <td className="font-bold text-ink [overflow-wrap:anywhere]">{p.code}</td>
                    <td>{off(p)}</td>
                    <td>{percent(p.commissionPercent)}</td>
                    <td>{days(p)}</td>
                    <td>
                      <span className="block">{countOf(p.bookings, 'booking', 'bookings')}</span>
                      {p.bookings > 0 && <span className="block">{formatPrice(p.commission)} commission</span>}
                    </td>
                    <td>{status(p)}</td>
                    <td className="text-right">{action(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
    </div>
  );
}
