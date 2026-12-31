'use client';

import { useState, useEffect } from 'react';
import { Icon } from '@/components/Icon';
import { Field, Input, Button, Card, CountPill, TableCard, Loader, TitleRow, FORM_PANEL } from '@/components/ui';
import { EDITING, EditingPill } from '@/components/admin/listLook';
import { wordButtonClass } from '@/components/site/button';
import { FormError } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import Modal, { ModalActions } from '@/components/Modal';
import { NETWORK_ERROR } from '@/lib/networkError';

// The event types offered by the "Event type" dropdown on the event forms
// (the old admin's Setup > Event Types). One field each: the name.
interface EventType { id: string; name: string; _count: { events: number } }

export default function AdminEventTypesPage() {
  const [types, setTypes] = useState<EventType[]>([]);
  // False until the first fetch returns, so the list doesn't claim to be empty while loading.
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  // In the form, or in the question about deleting.
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<EventType | null>(null);
  const [deleting, setDeleting] = useState(false);

  function load() {
    fetch('/api/admin/event-types').then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      setTypes(await r.json());
      setLoaded(true);
    }).catch(() => setLoadFailed(true));
  }
  useEffect(() => { load(); }, []);

  function startCreate() {
    setEditingId(null);
    setName('');
    setError(null);
    setConfirmDelete(null);
    setOpen(true);
  }

  function startEdit(t: EventType) {
    setEditingId(t.id);
    setName(t.name);
    setError(null);
    setConfirmDelete(null);
    setOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function close() {
    setOpen(false);
    setEditingId(null);
    setError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch(editingId ? `/api/admin/event-types/${editingId}` : '/api/admin/event-types', {
      method: editingId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    }).catch(() => null);
    setSaving(false);
    if (!res) { setError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(typeof data.error === 'string' ? data.error : 'Could not save the event type.'); return; }
    close();
    load();
  }

  async function handleDelete(t: EventType) {
    setError(null);
    setDeleting(true);
    const res = await fetch(`/api/admin/event-types/${t.id}`, { method: 'DELETE' }).catch(() => null);
    setDeleting(false);
    if (!res) { setError(NETWORK_ERROR); return; }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(typeof data.error === 'string' ? data.error : 'Could not delete that event type.'); return; }
    setConfirmDelete(null);
    // The one being edited is gone.
    if (editingId === t.id) close();
    load();
  }

  const isEditing = (t: EventType) => open && editingId === t.id;
  const stopAsking = () => { setConfirmDelete(null); setError(null); };

  return (
    <div className="flex flex-col gap-6">
      <TitleRow
        title="Event Types"
        help={<>Add an event type here, then pick it as the “Event type” when creating or editing an event. An event type already used by an event can’t be deleted, but it can be renamed.</>}
      >
        {!open && <Button type="button" onClick={startCreate}><Icon name="plus" size={19} strokeWidth={2.3} />New event type</Button>}
      </TitleRow>

      {open && (
        <form onSubmit={handleSave} aria-labelledby="type-title" className={FORM_PANEL}>
          <h2 id="type-title" className="mb-4 text-step text-ink">{editingId ? 'Edit event type' : 'New event type'}</h2>
          <Field label="Event type" className="max-w-[560px]">
            <Input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Professionals speed dating" autoFocus />
            {editingId && <p className="mt-2 leading-[1.45] text-ink-soft">Renaming changes the name on every event of this type, past and upcoming.</p>}
          </Field>
          {error && !confirmDelete && <FormError className="mb-5">{error}</FormError>}
          <div className="flex flex-wrap gap-2.5 border-t border-line pt-5 max-sm:[&>*]:flex-1">
            <Button type="submit" disabled={saving} loading={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create event type'}</Button>
            <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
          </div>
        </form>
      )}

      {/* Over the page, so it shows beside the Delete that was pressed, however far down the list. */}
      {confirmDelete && (
        <Modal title="Delete this event type?" onClose={stopAsking} busy={deleting}>
          <p className="break-words leading-[1.55] text-ink-soft">Delete <strong className="text-ink">{confirmDelete.name}</strong>? This can’t be undone.</p>
          {error && <FormError className="mt-4">{error}</FormError>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={stopAsking} disabled={deleting}>Cancel</Button>
            <Button type="button" variant="dangerSolid" onClick={() => handleDelete(confirmDelete)} disabled={deleting} loading={deleting}>Yes, delete</Button>
          </ModalActions>
        </Modal>
      )}

      {loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
        : !loaded ? <Loader label="Loading event types…" />
        : types.length === 0 ? <NothingHere title="No event types yet">Create one to start adding events.</NothingHere>
        : (
          <TableCard>
            <table className="admin-table" aria-label="Event types">
              <thead>
                <tr><th scope="col">Event type</th><th scope="col" className="w-[15%]">Events</th><th scope="col" className="w-[30%] text-right">Actions</th></tr>
              </thead>
              <tbody>
                {types.map((t) => (
                  <tr key={t.id} className={isEditing(t) ? 'bg-row-confirmed' : ''}>
                    <th scope="row" className={isEditing(t) ? EDITING : ''}><span className="break-words font-bold text-ink [overflow-wrap:anywhere]">{t.name}</span></th>
                    <td><CountPill>{t._count.events}</CountPill></td>
                    <td>
                      <span className="flex flex-wrap items-center justify-end gap-x-1.5">
                        {isEditing(t) ? <EditingPill /> : <button type="button" onClick={() => startEdit(t)} className={wordButtonClass()}>Edit<span className="sr-only"> {t.name}</span></button>}
                        {/* A type an event uses can't be deleted (the API refuses);
                            hiding the button avoids offering an action that can
                            only fail, as on Venues. */}
                        {t._count.events === 0 && (
                          <button type="button" onClick={() => { setConfirmDelete(t); setError(null); }} className={wordButtonClass(true)}>Delete<span className="sr-only"> {t.name}</span></button>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
    </div>
  );
}
