'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Field, Input, Button, Card, Loader, TableCard, TitleRow, FORM_PANEL } from '@/components/ui';
import { CityTicks, DatedBadge, EDITING, EditingPill, openRow } from '@/components/admin/listLook';
import { wordButtonClass } from '@/components/site/button';
import { FormError, FormSuccess } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import Modal, { ModalActions } from '@/components/Modal';
import { NETWORK_ERROR } from '@/lib/networkError';
import { useNarrowerThan } from '@/lib/useMediaQuery';

/**
 * Franchises (Gil, Nov): franchisees' logins. Each franchisee runs one or
 * more locations, and logs in with their email and password to the same
 * admin, limited to those locations: Events (and their bookings), Members
 * (search), Venues, Discount codes, Reports and My account. Their login only
 * works between the agreement's dates. src/lib/franchise.ts has the rules.
 */

interface Franchisee {
  id: string; name: string; email: string; mobile: string;
  cities: { id: string; name: string }[];
  agreementFrom: string; agreementTill: string;
  status: 'active' | 'not-started' | 'ended';
}
interface City { id: string; name: string }

const emptyForm = { name: '', email: '', mobile: '', cityIds: [] as string[], password: '', agreementFrom: '', agreementTill: '' };
type Form = typeof emptyForm;

/** "2026-12-01" as "01/12/2026", as the discount code pages show their dates. */
const day = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

export default function AdminFranchisesPage() {
  const [franchisees, setFranchisees] = useState<Franchisee[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loaded, setLoaded] = useState(false);
  // The franchisee being changed; null for a new one.
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // "Delete franchisee" asks first; what goes wrong is said there.
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const asCards = useNarrowerThan(1080);

  function load() {
    fetch('/api/admin/franchises').then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      const d = await r.json();
      setFranchisees(Array.isArray(d) ? d : []);
      setLoaded(true);
    }).catch(() => setLoadFailed(true));
  }
  useEffect(() => {
    load();
    fetch('/api/cities').then((r) => r.json()).then((d) => setCities(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const open = (next: Form, id: string | null) => {
    setEditing(id); setForm(next); setError(null); setNotice(null); setShowForm(true);
    // The form opens above the list: bring it into view.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const formOf = (f: Franchisee): Form => ({
    name: f.name, email: f.email, mobile: f.mobile, cityIds: f.cities.map((c) => c.id), password: '',
    agreementFrom: f.agreementFrom, agreementTill: f.agreementTill,
  });
  const toggleCity = (id: string, on: boolean) =>
    setForm((f) => ({ ...f, cityIds: on ? [...f.cityIds, id] : f.cityIds.filter((c) => c !== id) }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = editing
      ? await fetch(`/api/admin/franchises/${editing}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }).catch(() => null)
      : await fetch('/api/admin/franchises', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setSaving(false);
    if (!res) { setError(NETWORK_ERROR); return; }
    if (!res.ok) { setError(typeof data.error === 'string' ? data.error : 'Please check the franchisee’s details.'); return; }
    setShowForm(false);
    setNotice(editing
      ? `${data.name} is saved.${form.password ? ' Their new password works now, and they’re logged out everywhere else.' : ''}`
      : `${data.name} can now log in at fastmatch.com.au with ${data.email} and the password you chose. Please give them the password yourself: it isn’t emailed.`);
    load();
  }

  const current = franchisees.find((f) => f.id === editing);

  async function remove() {
    if (!current) return;
    setDeleteError(null);
    setDeleting(true);
    const res = await fetch(`/api/admin/franchises/${editing}`, { method: 'DELETE' }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setDeleting(false);
    if (!res) { setDeleteError(NETWORK_ERROR); return; }
    if (!res.ok) { setDeleteError(typeof data.error === 'string' ? data.error : 'Could not delete this franchisee.'); return; }
    setAsking(false);
    setShowForm(false);
    setNotice(`${current.name}’s login is deleted. Their locations’ events, venues and discount codes are still there.`);
    load();
  }

  const isEditing = (f: Franchisee) => showForm && editing === f.id;
  const where = (f: Franchisee) => f.cities.map((c) => c.name).join(', ');
  const days = (f: Franchisee) => `${day(f.agreementFrom)} to ${day(f.agreementTill)}`;
  const status = (f: Franchisee) => <DatedBadge status={f.status} from={day(f.agreementFrom)} ended="Ended" />;
  const action = (f: Franchisee) => (isEditing(f) ? <EditingPill />
    : <button type="button" onClick={() => open(formOf(f), f.id)} className={wordButtonClass()}>Edit<span className="sr-only"> {f.name}</span></button>);

  return (
    <div className="flex flex-col gap-6">
      <TitleRow
        title="Franchises"
        help={<>Franchisees log in with their email and password to the admin for their own locations only: Events (with bookings), Members (search), Venues, Discount codes, Reports and My account. Their login works only between the agreement’s dates, and their reports cover only those dates.</>}
      >
        <Button type="button" onClick={() => open(emptyForm, null)}><Icon name="plus" size={19} strokeWidth={2.3} />New franchisee</Button>
      </TitleRow>

      {notice && <FormSuccess>{notice}</FormSuccess>}

      {showForm && (
        <form onSubmit={save} aria-labelledby="franchisee-title" className={FORM_PANEL}>
          <h2 id="franchisee-title" className="mb-4 break-words text-step text-ink">{editing ? form.name || 'Franchisee' : 'New franchisee'}</h2>
          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Field label="Full name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Mobile"><Input required type="tel" value={form.mobile} placeholder="0412 345 678" onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></Field>
            <Field label="Email (their login)"><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label={editing ? 'New password (leave empty to keep theirs)' : 'Password'}>
              <Input type="text" autoComplete="new-password" required={!editing} minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
          </div>
          <p className="-mt-1.5 mb-4 max-w-[70em] leading-[1.45] text-ink-soft">
            At least 8 characters. Give it to them yourself: it isn’t emailed. They can change it on My account. The email can’t be
            one a member already uses: a franchisee’s login is an account of its own.
          </p>
          <div className="grid grid-cols-1 gap-x-4 min-[375px]:grid-cols-2">
            <Field label="Agreement from"><Input type="date" required className="max-sm:!px-2.5" value={form.agreementFrom} onChange={(e) => setForm({ ...form, agreementFrom: e.target.value })} /></Field>
            <Field label="Agreement till"><Input type="date" required className="max-sm:!px-2.5" value={form.agreementTill} onChange={(e) => setForm({ ...form, agreementTill: e.target.value })} /></Field>
          </div>
          <p className="-mt-1.5 mb-4 leading-[1.45] text-ink-soft">From 12:00 am on the first day to 11:59 pm on the last, Sydney time. Outside these dates they can’t log in.</p>
          <CityTicks cities={cities} ticked={form.cityIds} onTick={toggleCity}
            help="They see and manage everything in these locations, what’s there already included. A location has one franchisee at a time. Member emails about their events give their email address to write to." />

          {error && <FormError className="mb-5">{error}</FormError>}
          <div className="flex flex-wrap gap-2.5 border-t border-line pt-5 max-sm:[&>*]:flex-auto">
            <Button type="submit" disabled={saving} loading={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create franchisee'}</Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            {editing && <Button type="button" variant="danger" onClick={() => { setDeleteError(null); setAsking(true); }} className="sm:ml-auto">Delete franchisee</Button>}
          </div>
          {editing && (
            <p className="mt-4 leading-[1.45] text-ink-soft">Deleting removes their login only: their locations’ events, venues and discount codes stay.</p>
          )}
        </form>
      )}

      {asking && current && (
        <Modal title="Delete this franchisee?" onClose={() => setAsking(false)} busy={deleting}>
          <p className="break-words leading-[1.55] text-ink-soft">
            Delete <strong className="text-ink">{current.name}</strong>’s franchise login? Their locations’ events, venues and discount codes stay. This can’t be undone.
          </p>
          {deleteError && <FormError className="mt-4">{deleteError}</FormError>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setAsking(false)} disabled={deleting}>Cancel</Button>
            <Button type="button" variant="dangerSolid" onClick={remove} disabled={deleting} loading={deleting}>Yes, delete</Button>
          </ModalActions>
        </Modal>
      )}

      {loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
        : !loaded ? <Loader label="Loading franchisees…" />
        : franchisees.length === 0 ? !showForm && <NothingHere title="No franchisees yet">Press “New franchisee” to add one.</NothingHere>
        : asCards ? (
          <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {franchisees.map((f) => (
              <li key={f.id} onClick={openRow} className={`flex cursor-pointer flex-col gap-1 rounded-admin border border-line p-4 leading-[1.45] text-ink-soft shadow-flat transition-colors hover:bg-mist ${isEditing(f) ? EDITING : 'bg-white'}`}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 break-words text-title text-ink">{f.name}</h2>
                  {status(f)}
                </div>
                <p>{where(f)}</p>
                <p className="[overflow-wrap:anywhere]">{f.email}</p>
                <p>{f.mobile}</p>
                <p>Agreement {days(f)}</p>
                <div className="-ml-2 mt-auto flex pt-1">{action(f)}</div>
              </li>
            ))}
          </ul>
        ) : (
          <TableCard>
            <table className="admin-table" aria-label="Franchisees">
              <thead>
                <tr>
                  <th scope="col" className="w-[18%]">Name</th>
                  <th scope="col" className="w-[17%]">Locations</th>
                  <th scope="col">Contact</th>
                  <th scope="col" className="w-[17%]">Agreement</th>
                  <th scope="col" className="w-[14%]">Status</th>
                  <th scope="col" className="w-[8%] text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {franchisees.map((f) => (
                  <tr key={f.id} onClick={openRow} className={`cursor-pointer transition-colors hover:bg-mist ${isEditing(f) ? 'bg-row-confirmed' : ''}`}>
                    <th scope="row" className={isEditing(f) ? EDITING : ''}><span className="font-bold text-ink [overflow-wrap:anywhere]">{f.name}</span></th>
                    <td>{where(f)}</td>
                    <td className="[overflow-wrap:anywhere]"><span className="block">{f.email}</span><span className="block">{f.mobile}</span></td>
                    <td>{days(f)}</td>
                    <td>{status(f)}</td>
                    <td className="text-right">{action(f)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
    </div>
  );
}
