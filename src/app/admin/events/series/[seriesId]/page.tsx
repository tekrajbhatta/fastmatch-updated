'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button, Card, Loader, BackLink, TableCard, Tick, TitleRow } from '@/components/ui';
import { VisibilityPill } from '@/components/admin/eventLook';
import { FormError, FormSuccess, Notice } from '@/components/site/form';
import LoadFailed from '@/components/site/LoadFailed';
import EventWhen from '@/components/EventWhen';
import { NETWORK_ERROR } from '@/lib/networkError';
import { countOf } from '@/lib/plural';
import CancelSummary, { type CancelResult } from '@/components/CancelSummary';

interface SeriesEvent {
  id: string; number: number; name: string; startsAt: string; visibility: string; status: string;
  _count: { bookings: number }; city: { name: string };
}

export default function SeriesPage() {
  const { seriesId } = useParams<{ seriesId: string }>();
  const router = useRouter();
  const [events, setEvents] = useState<SeriesEvent[]>([]);
  // False until the first fetch returns, so the list doesn't claim to be empty while loading.
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<{ text: string; warn: boolean } | null>(null);
  // "Delete selected" left these booked events as they are, and asks Gil
  // whether to cancel them instead (Q4).
  const [askCancel, setAskCancel] = useState<{ id: string; number: number }[] | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelResult, setCancelResult] = useState<CancelResult | null>(null);
  // "Delete selected" asks first: deleting can't be undone, and the button
  // sits next to "Make not public".
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  function load() {
    fetch(`/api/admin/events/series/${seriesId}`).then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      setEvents(await r.json());
      setLoaded(true);
    }).catch(() => setLoadFailed(true));
  }
  useEffect(() => { load(); }, [seriesId]);

  function toggle(id: string) {
    const next = new Set(checked);
    next.has(id) ? next.delete(id) : next.add(id);
    setChecked(next);
  }
  function toggleAll(on: boolean) {
    setChecked(on ? new Set(events.map((e) => e.id)) : new Set());
  }

  async function runAction(action: 'DELETE' | 'SET_NOT_PUBLIC' | 'SET_PUBLIC') {
    setResult(null);
    setAskCancel(null);
    setCancelResult(null);
    const res = await fetch(`/api/admin/events/series/${seriesId}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, eventIds: Array.from(checked) }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res || !data) { setResult({ text: NETWORK_ERROR, warn: true }); return; }
    if (!res.ok) { setResult({ text: typeof data.error === 'string' ? data.error : 'That didn’t work. Please try again.', warn: true }); return; }
    if (action === 'DELETE') {
      setResult(deleteMessage(data.deleted, data.withBookings?.length ?? 0, data.leftAlone ?? []));
      if (data.withBookings?.length) setAskCancel(data.withBookings);
    } else {
      setResult({ text: `${countOf(data.updated, 'event', 'events')} updated.`, warn: false });
    }
    setChecked(new Set());
    load();
  }

  // YES: each is cancelled as from its own page: everyone booked is emailed
  // and texted, and card payments are refunded.
  async function cancelBooked() {
    if (!askCancel) return;
    setCancelling(true);
    const res = await fetch(`/api/admin/events/series/${seriesId}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'CANCEL', eventIds: askCancel.map((e) => e.id) }),
    }).catch(() => null);
    setCancelling(false);
    // Asked again, so it can be answered again.
    if (!res) { setResult({ text: NETWORK_ERROR, warn: true }); return; }
    const data = await res.json().catch(() => ({}));
    setAskCancel(null);
    if (!res.ok) { setResult({ text: typeof data.error === 'string' ? data.error : 'Could not cancel them.', warn: true }); return; }
    setResult(null);
    setCancelResult(data);
    load();
  }

  // NO: left exactly as they are.
  function keepBooked() {
    const n = askCancel?.length ?? 0;
    setAskCancel(null);
    setResult({ text: `${n === 1 ? 'The event with bookings was' : `The ${n} events with bookings were`} left as ${n === 1 ? 'it was' : 'they were'}.`, warn: false });
  }

  const allChecked = events.length > 0 && checked.size === events.length;

  if (!loaded && loadFailed) return <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/admin/events" className="!-mb-2.5">Back to events</BackLink>
      <TitleRow
        title="Event series"
        help={(
          <>
            Select the events you want, then apply an action to just those, not the whole series. Deleting can&apos;t be
            undone: events with no bookings are removed for good. An event with bookings can&apos;t be deleted: you&apos;re asked
            whether to cancel it instead, which emails and texts the people booked and refunds card payments. Making an
            event not public only hides it: its bookings stay and nobody is told.
          </>
        )}
      />

      <div className="flex max-w-[860px] flex-col gap-4">
        <Tick checked={allChecked} onChange={(e) => toggleAll(e.target.checked)} label={`Select all (${checked.size} selected)`} className="self-start" />
        <TableCard>
          <table className="admin-table" aria-label="Events in the series">
            <thead>
              <tr>
                <th scope="col" className="w-10 max-sm:!pl-4"><span className="sr-only">Selected</span></th>
                <th scope="col" className="max-sm:hidden">#</th>
                <th scope="col">Start</th>
                <th scope="col" className="max-sm:hidden">Bookings</th>
                <th scope="col" className="max-sm:hidden">Status</th>
              </tr>
            </thead>
            <tbody>
              {!loaded && <tr><td colSpan={5}><Loader label="Loading the series…" /></td></tr>}
              {events.map((e) => (
                <tr key={e.id} className={checked.has(e.id) ? 'bg-row-confirmed' : ''}>
                  <td className="!py-0 max-sm:!pl-4"><Tick checked={checked.has(e.id)} onChange={() => toggle(e.id)} label={<span className="sr-only">Event #{e.number}</span>} className="min-w-[44px]" /></td>
                  <td className="max-sm:hidden">#{e.number}</td>
                  <th scope="row">
                    <span className="font-bold text-ink"><EventWhen startsAt={e.startsAt} city={e.city?.name} /></span>
                    {/* A phone has no room for columns of these. */}
                    <span className="mt-0.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 sm:hidden">
                      <span>#{e.number} · {countOf(e._count.bookings, 'booking', 'bookings')}</span>
                      <VisibilityPill event={e} />
                    </span>
                  </th>
                  <td className="max-sm:hidden">{e._count.bookings}</td>
                  {/* A booked event that "Delete selected" cancelled says so,
                      rather than still reading Public. */}
                  <td className="max-sm:hidden"><VisibilityPill event={e} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>

        <div className="flex flex-wrap gap-2.5">
          <Button type="button" variant="ghost" disabled={!checked.size} onClick={() => runAction('SET_NOT_PUBLIC')}>Make not public</Button>
          <Button type="button" variant="ghost" disabled={!checked.size} onClick={() => runAction('SET_PUBLIC')}>Make public</Button>
          <Button type="button" variant="danger" disabled={!checked.size} onClick={() => { setResult(null); setConfirmingDelete(true); }}>Delete selected</Button>
        </div>

        {confirmingDelete && checked.size > 0 && (() => {
          const chosen = events.filter((e) => checked.has(e.id));
          const unbooked = chosen.filter((e) => e._count.bookings === 0);
          const booked = chosen.length - unbooked.length;
          return (
            <Notice tone="bad" className="flex flex-col gap-3">
              <p className="font-bold">
                Delete {chosen.length === 1 ? 'the selected event' : `the ${chosen.length} selected events`} ({chosen.map((e) => `#${e.number}`).join(', ')})?
              </p>
              <ul className="list-outside list-disc space-y-1 pl-5">
                {unbooked.length > 0 && (
                  <li>{unbooked.length === 1 ? '1 event nobody has booked is' : `${unbooked.length} events nobody has booked are`} deleted for good. This can&apos;t be undone.</li>
                )}
                {booked > 0 && (
                  <li>{booked === 1 ? '1 event has' : `${booked} events have`} bookings, so {booked === 1 ? 'it isn’t' : 'they aren’t'} deleted: you&apos;ll be asked whether to cancel {booked === 1 ? 'it' : 'them'} instead.</li>
                )}
              </ul>
              <div className="flex flex-wrap gap-2.5">
                <Button type="button" variant="danger" onClick={() => { setConfirmingDelete(false); runAction('DELETE'); }}>Yes, delete</Button>
                <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>Keep them</Button>
              </div>
            </Notice>
          );
        })()}

        {result && (result.warn ? <FormError>{result.text}</FormError> : <FormSuccess>{result.text}</FormSuccess>)}
        {askCancel && (
          <Notice tone="warn" className="flex flex-col gap-3">
            <p className="font-bold">
              Do you want to cancel {askCancel.length === 1 ? 'the event' : `these ${askCancel.length} events`} ({askCancel.map((e) => `#${e.number}`).join(', ')}) and notify bookings and refund?
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button type="button" variant="danger" onClick={cancelBooked} disabled={cancelling} loading={cancelling}>{cancelling ? 'Cancelling…' : 'Yes'}</Button>
              <Button type="button" variant="ghost" onClick={keepBooked} disabled={cancelling}>No</Button>
            </div>
          </Notice>
        )}
        {cancelResult && <div role="status"><Card><CancelSummary result={cancelResult} /></Card></div>}
      </div>

      {/* Again at the end of the page on a phone. */}
      <Button type="button" variant="ghost" onClick={() => router.push('/admin/events')} className="w-full md:hidden">Back to events</Button>
    </div>
  );
}

// What "Delete selected" did, in plain words rather than "0 deleted". An
// event with bookings is never deleted: it's left as it is, and Gil is asked
// whether to cancel it instead (the question under this message).
function deleteMessage(deleted: number, withBookings: number, leftAlone: { number: number; reason: string }[]): { text: string; warn: boolean } {
  const parts: string[] = [];
  if (deleted > 0) parts.push(`${deleted} event${deleted === 1 ? '' : 's'} deleted.`);
  if (withBookings === 1) parts.push('Cannot delete an event with bookings.');
  else if (withBookings > 1) parts.push(`Cannot delete events with bookings (${withBookings} of them).`);
  for (const e of leftAlone) parts.push(`#${e.number} has bookings, so it can't be deleted. ${e.reason}`);
  return { text: parts.join(' ') || 'Nothing was deleted.', warn: withBookings > 0 || leftAlone.length > 0 };
}
