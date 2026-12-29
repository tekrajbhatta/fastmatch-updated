'use client';

import { Fragment, useState, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Field, Input, Select, Textarea, Button, Card, CountPill, TableCard, Badge, Loader, TitleRow, FORM_PANEL } from '@/components/ui';
import { wordButtonClass } from '@/components/site/button';
import { FormError, FormSuccess } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import PhotoUploadField from '@/components/PhotoUploadField';
import { Spinner } from '@/components/Spinner';
import Modal, { ModalActions } from '@/components/Modal';
import { NETWORK_ERROR } from '@/lib/networkError';
import { useNarrowerThan } from '@/lib/useMediaQuery';
import { countOf } from '@/lib/plural';
import { useStaff, onlyMine } from '@/components/StaffContext';

interface City { id: string; name: string; }
interface Venue {
  id: string; name: string; address: string | null; phone: string | null;
  websiteUrl: string | null; logoUrl: string | null; imageUrl: string | null; description: string | null;
  city: { id: string; name: string };
  _count: { events: number };
}

const EMPTY = { name: '', cityId: '', address: '', phone: '', websiteUrl: '', logoUrl: '', imageUrl: '', description: '' };

export default function AdminVenuesPage() {
  const [venues, setVenues] = useState<Venue[]>([]);
  // False until the first fetch returns, so the list doesn't claim to be empty while loading.
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [cities, setCities] = useState<City[]>([]);
  // A franchisee's venues are in their own locations (src/lib/staff.ts).
  const { cities: myCities } = useStaff();
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Duplicating or deleting didn't work: said at that venue, or in the question.
  const [said, setSaid] = useState<{ id: string; text: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Venue | null>(null);
  const [deleting, setDeleting] = useState(false);
  const asCards = useNarrowerThan(1080);
  const [duplicating, setDuplicating] = useState<string | null>(null);

  function load() {
    return fetch('/api/admin/venues').then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      setVenues(await r.json());
      setLoaded(true);
    }).catch(() => setLoadFailed(true));
  }

  useEffect(() => {
    load();
    fetch('/api/cities').then((r) => r.json()).then((all: City[]) => {
      if (!Array.isArray(all)) return;
      const data = onlyMine(all, myCities);
      setCities(data);
      setForm((f) => (f.cityId ? f : { ...f, cityId: data[0]?.id ?? '' }));
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startCreate() {
    setEditingId(null);
    setForm({ ...EMPTY, cityId: cities[0]?.id ?? '' });
    setError(null);
    setSaid(null);
    setNotice(null);
    setOpen(true);
  }

  function startEdit(v: Venue) {
    setEditingId(v.id);
    setForm({
      name: v.name, cityId: v.city.id, address: v.address ?? '',
      phone: v.phone ?? '', websiteUrl: v.websiteUrl ?? '',
      logoUrl: v.logoUrl ?? '', imageUrl: v.imageUrl ?? '', description: v.description ?? '',
    });
    setError(null);
    setSaid(null);
    setNotice(null);
    setOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch(editingId ? `/api/admin/venues/${editingId}` : '/api/admin/venues', {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res) { setError(NETWORK_ERROR); return; }
    // Surface the API's own message (e.g. "GG Bar already exists in Sydney.")
    if (!res.ok) { setError(typeof data.error === 'string' ? data.error : 'Please check the venue details.'); return; }
    setOpen(false);
    setEditingId(null);
    setNotice(null);
    load();
  }

  async function handleDelete(v: Venue) {
    setSaid(null);
    setDeleting(true);
    const res = await fetch(`/api/admin/venues/${v.id}`, { method: 'DELETE' }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setDeleting(false);
    if (!res) { setSaid({ id: v.id, text: NETWORK_ERROR }); return; }
    if (!res.ok) { setSaid({ id: v.id, text: typeof data.error === 'string' ? data.error : 'Could not delete that venue.' }); return; }
    setConfirmDelete(null);
    // The one being edited is gone.
    if (editingId === v.id) { setOpen(false); setEditingId(null); }
    load();
  }

  // Copies every field, then opens the copy for editing — rename it and save.
  async function handleDuplicate(v: Venue) {
    setSaid(null);
    setDuplicating(v.id);
    const res = await fetch(`/api/admin/venues/${v.id}/duplicate`, { method: 'POST' }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setDuplicating(null);
    if (!res) { setSaid({ id: v.id, text: NETWORK_ERROR }); return; }
    if (!res.ok) { setSaid({ id: v.id, text: typeof data.error === 'string' ? data.error : 'Could not duplicate that venue.' }); return; }
    await load();
    startEdit(data);
    setNotice(`Copy of ${v.name} created. Give it its own name and save.`);
  }

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  // A venue events are at keeps its city (the server refuses too).
  const used = editingId ? venues.find((v) => v.id === editingId)?._count.events ?? 0 : 0;
  const isEditing = (v: Venue) => open && editingId === v.id;

  // Its own logo or picture, or a small icon.
  const picture = (v: Venue) => (v.logoUrl || v.imageUrl
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={(v.logoUrl || v.imageUrl)!} alt="" className="h-[42px] w-[42px] flex-none rounded-full object-cover" />
    : <span aria-hidden="true" className="inline-flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full bg-lilac text-violet"><Icon name="store" size={20} /></span>);
  const buttons = (v: Venue) => {
    const which = <span className="sr-only"> {v.name}</span>;
    return (
      <>
        {isEditing(v)
          ? <span className="inline-flex items-center rounded-full bg-plum px-[13px] py-2 font-bold leading-none text-white">Editing</span>
          : <button type="button" onClick={() => startEdit(v)} className={wordButtonClass()}>Edit{which}</button>}
        {/* Deleting a venue an event uses is refused by the API;
            hiding the button avoids offering an action that can
            only fail. */}
        {v._count.events === 0 && <button type="button" onClick={() => { setSaid(null); setConfirmDelete(v); }} className={wordButtonClass(true)}>Delete{which}</button>}
        <button type="button" onClick={() => handleDuplicate(v)} disabled={duplicating !== null} className={wordButtonClass()}>
          {duplicating === v.id && <Spinner className="h-4 w-4" />}
          {duplicating === v.id ? 'Duplicating…' : 'Duplicate'}{which}
        </button>
      </>
    );
  };
  const message = (v: Venue) => said?.id === v.id && !confirmDelete && <FormError>{said.text}</FormError>;

  return (
    <div className="flex flex-col gap-6">
      <TitleRow title="Venues" help="Add a venue here, then pick it when creating an event or a blast. Its image and description are copied in, ready to edit. Venues already in use by an event can’t be deleted.">
        {!open && <Button type="button" onClick={startCreate}><Icon name="plus" size={19} strokeWidth={2.3} />Create venue</Button>}
      </TitleRow>

      {open && (
        <form onSubmit={handleSave} aria-labelledby="venue-title" className={FORM_PANEL}>
          <h2 id="venue-title" className="mb-4 text-step text-ink">{editingId ? 'Edit venue' : 'Create venue'}</h2>
          {notice && <FormSuccess className="mb-5">{notice}</FormSuccess>}
          <div className="grid grid-cols-1 gap-x-11 lg:grid-cols-[2fr_1.1fr]">
            <div className="min-w-0">
              <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-[1.6fr_1fr]">
                <Field label="Venue name">
                  <Input required value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="GG Bar" />
                </Field>
                <Field label="City">
                  <Select required value={form.cityId} disabled={used > 0} aria-describedby={used > 0 ? 'venue-city-help' : undefined} onChange={(e) => set({ cityId: e.target.value })}>
                    {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </Field>
              </div>
              {used > 0 && (
                <p id="venue-city-help" className="-mt-1.5 mb-4 flex gap-2 leading-[1.45] text-ink-soft">
                  <Icon name="info" size={18} className="mt-[3px] text-violet" />
                  <span>{used === 1 ? 'An event is' : `${used} events are`} at this venue, so its city can&apos;t change. For the same venue in another city, use Duplicate.</span>
                </p>
              )}
              <Field label="Address">
                <Input value={form.address} onChange={(e) => set({ address: e.target.value })} placeholder="23 Walker St, North Sydney" />
              </Field>
              <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                <Field label="Phone">
                  <Input value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="(02) 9955 1234" />
                </Field>
                <Field label="Website">
                  <Input value={form.websiteUrl} onChange={(e) => set({ websiteUrl: e.target.value })} placeholder="ggbar.com.au" />
                </Field>
              </div>
              <Field label="Description">
                <Textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) => set({ description: e.target.value })}
                  placeholder="A few words about the venue: the setting, the drinks, how to find it."
                />
              </Field>
            </div>
            <div className="grid min-w-0 content-start gap-x-4 [grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))]">
              <PhotoUploadField label="Venue logo" value={form.logoUrl} onChange={(url) => set({ logoUrl: url })} hint="Optional." />
              <PhotoUploadField label="Venue image" value={form.imageUrl} onChange={(url) => set({ imageUrl: url })} wide
                hint="Optional. Used as the photo when this venue is picked for an event or blast." />
            </div>
          </div>

          {error && <FormError className="mb-5">{error}</FormError>}
          <div className="flex flex-wrap gap-2.5 border-t border-line pt-5 max-sm:[&>*]:flex-1">
            <Button type="submit" disabled={saving} loading={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create venue'}</Button>
            <Button type="button" variant="ghost" onClick={() => { setOpen(false); setEditingId(null); setError(null); setNotice(null); }}>Cancel</Button>
          </div>
        </form>
      )}

      {/* Over the page, so it shows beside the Delete that was pressed, however far down the list. */}
      {confirmDelete && (
        <Modal title="Delete this venue?" onClose={() => { setConfirmDelete(null); setSaid(null); }} busy={deleting}>
          <p className="leading-[1.55] text-ink-soft">
            Delete <strong className="text-ink">{confirmDelete.name}</strong>? This can&apos;t be undone.
          </p>
          {said && <FormError className="mt-4">{said.text}</FormError>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => { setConfirmDelete(null); setSaid(null); }} disabled={deleting}>Cancel</Button>
            <Button type="button" variant="danger" onClick={() => handleDelete(confirmDelete)} disabled={deleting} loading={deleting}>Yes, delete</Button>
          </ModalActions>
        </Modal>
      )}

      {loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
        : !loaded ? <Loader label="Loading venues…" />
        : venues.length === 0 ? <NothingHere title="No venues yet">Create one to start adding events.</NothingHere>
        : asCards ? (
          // A phone or a tablet: one card per venue, its buttons underneath.
          <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {venues.map((v) => (
              <li key={v.id} className={`flex flex-col gap-2.5 rounded-admin border border-line p-4 leading-[1.4] text-ink-soft shadow-flat ${isEditing(v) ? EDITING : 'bg-white'}`}>
                <div className="flex items-start gap-3.5">
                  {picture(v)}
                  <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="min-w-0 text-title text-ink">{v.name}</h2>
                      <Badge tone={v._count.events > 0 ? 'green' : 'muted'}>{countOf(v._count.events, 'event', 'events')}</Badge>
                    </div>
                    <p>{[v.address, v.city.name].filter(Boolean).join(', ')}</p>
                    {v.phone && <p>{v.phone}</p>}
                    {v.websiteUrl && <p>{v.websiteUrl}</p>}
                  </div>
                </div>
                {message(v)}
                <div className="-ml-2 mt-auto flex flex-wrap items-center gap-1.5">{buttons(v)}</div>
              </li>
            ))}
          </ul>
        ) : (
          <TableCard>
            <table className="admin-table" aria-label="Venues">
              <thead>
                <tr>
                  <th scope="col" className="w-[24%]">Venue</th>
                  <th scope="col" className="w-[10%]">City</th>
                  <th scope="col">Address</th>
                  <th scope="col" className="w-[17%]">Contact</th>
                  <th scope="col" className="w-[7%]">Events</th>
                  <th scope="col" className="w-[21%] text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {venues.map((v) => (
                  <Fragment key={v.id}>
                    <tr className={isEditing(v) ? 'bg-row-confirmed' : ''}>
                      <th scope="row" className={isEditing(v) ? 'shadow-[inset_6px_0_0_theme(colors.violet.DEFAULT)]' : ''}>
                        <span className="flex items-center gap-3.5">
                          {picture(v)}
                          <span className="min-w-0 break-words text-[17px] font-bold leading-[1.35] text-ink">{v.name}</span>
                        </span>
                      </th>
                      <td>{v.city.name}</td>
                      <td className="[overflow-wrap:anywhere]">{v.address ?? '-'}</td>
                      <td className="[overflow-wrap:anywhere]">
                        {v.phone && <span className="block">{v.phone}</span>}
                        {v.websiteUrl && <span className="block">{v.websiteUrl}</span>}
                        {!v.phone && !v.websiteUrl && '-'}
                      </td>
                      <td><CountPill>{v._count.events}</CountPill></td>
                      <td><span className="flex flex-wrap items-center justify-end gap-x-1.5">{buttons(v)}</span></td>
                    </tr>
                    {said?.id === v.id && !confirmDelete && <tr className="bg-mist"><td colSpan={6}>{message(v)}</td></tr>}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
    </div>
  );
}

/** The card of the venue in the form above. */
const EDITING = 'bg-row-confirmed shadow-[inset_6px_0_0_theme(colors.violet.DEFAULT)]';
