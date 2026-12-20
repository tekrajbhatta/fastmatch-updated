'use client';

import { useEffect, useState } from 'react';
import { BackLink, Button, Card, Field, Loader, Select } from '@/components/ui';
import Modal from '@/components/Modal';
import { eventLabel } from '@/lib/eventLabel';
import { adWhen } from '@/lib/socialAd';

/**
 * Social Ads (Gil, 20 Dec 2026): every ad saved in his Ad Maker, to open,
 * duplicate for another event, or delete. One list for all events, since an
 * ad is reused and some aren't about an event at all.
 *
 * ?event=<id> (an event's "Social Ads" card): that event's ads first, and
 * the others ready to use for it. ?copy=<ad id> (Duplicate in the Ad Maker)
 * opens the "Duplicate" box for that ad.
 *
 * Using an ad for another event always makes a copy
 * (/api/admin/social-ads/:id/copy): the one it came from doesn't change.
 */
interface Ad { id: string; name: string; updatedAt: string; by: string | null; event: { id: string; number: number; text: string } | null }
interface EventChoice { id: string; number: number; name: string; startsAt: string; status: string; theme: { name: string }; city: { name: string }; venue: { name: string } }

/** "Duplicate" has no event to start with: it has to be picked, so a copy isn't made for the wrong one. */
const ASK = 'ask';

const eventText = (e: EventChoice) => `#${e.number} ${eventLabel(e)}, ${adWhen(e.startsAt, e.city.name)}`;

export default function SocialAdsPage() {
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [events, setEvents] = useState<EventChoice[]>([]);
  const [eventId, setEventId] = useState('');
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // "Duplicate" and "+ New ad" ask which event it's for.
  const [asking, setAsking] = useState<{ copy: Ad | null } | null>(null);
  const [choice, setChoice] = useState('');
  const [deleting, setDeleting] = useState<Ad | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const list = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(url))));
    setEventId(query.get('event') ?? '');
    Promise.all([list('/api/admin/social-ads'), list('/api/admin/events')]).then(([a, e]: [Ad[], EventChoice[]]) => {
      setEvents(e);
      setAds(a);
      const copy = a.find((x) => x.id === query.get('copy'));
      if (copy) ask(copy);
    }).catch(() => setFailed(true));
    // Back from the Ad Maker can show this page as it was left: load it again.
    const onShow = (ev: PageTransitionEvent) => { if (ev.persisted) window.location.reload(); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const upcoming = events
    .filter((e) => e.status === 'UPCOMING' && new Date(e.startsAt) > new Date())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  function ask(copy: Ad | null) {
    setError(null);
    setChoice(copy ? ASK : '');
    setAsking({ copy });
  }

  const adMaker = (query: string) => { window.location.href = `/admin/ad-maker?${query}${eventId ? `&from=${eventId}` : ''}`; };

  async function copyFor(ad: Ad, forEvent: string) {
    setError(null);
    setBusy(ad.id);
    const res = await fetch(`/api/admin/social-ads/${ad.id}/copy`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eventId: forEvent || null }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok) { setBusy(null); setAsking(null); setError(typeof data.error === 'string' ? data.error : 'The ad could not be copied. Please try again.'); return; }
    // The busy button stays until the Ad Maker opens.
    adMaker(`ad=${data.id}`);
  }

  async function remove(ad: Ad) {
    setBusy(ad.id);
    const res = await fetch(`/api/admin/social-ads/${ad.id}`, { method: 'DELETE' }).catch(() => null);
    setBusy(null);
    setDeleting(null);
    if (!res || (!res.ok && res.status !== 404)) { setError('The ad could not be deleted. Please try again.'); return; }
    setAds((list) => list?.filter((a) => a.id !== ad.id) ?? null);
  }

  const event = eventId ? events.find((e) => e.id === eventId) : undefined;
  const mine = ads?.filter((a) => event && a.event?.id === event.id) ?? [];
  const others = ads?.filter((a) => !event || a.event?.id !== event.id) ?? [];
  const card = (ad: Ad, reuse: boolean) => (
    <AdCard key={ad.id} ad={ad} busy={busy === ad.id} disabled={busy !== null}
      onOpen={() => adMaker(`ad=${ad.id}`)} onDuplicate={() => ask(ad)} onDelete={() => { setError(null); setDeleting(ad); }}
      onUse={reuse && event ? () => copyFor(ad, event.id) : undefined} />
  );

  return (
    <div>
      {event && <BackLink href={`/admin/events/${event.id}`}>Back to event</BackLink>}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1 basis-64">
          <h1 className="mb-1 text-2xl font-extrabold text-ink">Social Ads</h1>
          <p className="text-sm text-ink/60">
            {event ? <>For <b className="text-ink">{eventText(event)}</b></> : 'Pictures for Eventbrite, Facebook, Meetup and Instagram. Open one to change it or download it, or duplicate it for another event.'}
          </p>
        </div>
        {ads && (
          <Button onClick={() => (event ? adMaker(`event=${event.id}`) : ask(null))} className="shrink-0 whitespace-nowrap">
            {event ? '+ New ad for this event' : '+ New ad'}
          </Button>
        )}
      </div>

      {error && <p role="alert" className="mb-4 text-sm font-medium text-coral">{error}</p>}
      {failed && <p role="alert" className="text-sm font-medium text-coral">The ads couldn&apos;t be loaded. Please refresh the page.</p>}
      {!ads && !failed && <Loader label="Loading ads…" />}

      {ads && event && (
        <>
          <h2 className="mb-3 text-base font-extrabold text-ink">This event&apos;s ads</h2>
          {mine.length ? <Grid>{mine.map((a) => card(a, false))}</Grid> : <Card><p className="text-sm text-ink/60">No ads for this event yet. Make a new one{others.length ? ', or use one of your other ads below' : ''}.</p></Card>}
          {others.length > 0 && (
            <>
              <h2 className="mb-1 mt-8 text-base font-extrabold text-ink">Your other ads</h2>
              <p className="mb-3 text-sm text-ink/60">&quot;Use for this event&quot; makes a copy with this event&apos;s title, ages, venue and date. The design, photo, offer and code stay the same, and the first ad doesn&apos;t change.</p>
              <Grid>{others.map((a) => card(a, true))}</Grid>
            </>
          )}
        </>
      )}
      {ads && !event && (others.length ? <Grid>{others.map((a) => card(a, false))}</Grid> : <Card><p className="text-sm text-ink/60">No saved ads yet. Make one, then press Save in the Ad Maker to keep it here.</p></Card>)}

      {asking && (
        <Modal title={asking.copy ? 'Duplicate this ad' : 'New ad'} onClose={() => setAsking(null)} busy={busy !== null}>
          <Field label="Which event is it for?">
            <Select value={choice} onChange={(e) => setChoice(e.target.value)} disabled={busy !== null}>
              {choice === ASK && <option value={ASK}>Choose an event…</option>}
              <option value="">No event (a general ad)</option>
              {upcoming.map((e) => <option key={e.id} value={e.id}>{eventText(e)} · {e.venue.name}</option>)}
            </Select>
          </Field>
          <p className="-mt-2 mb-4 text-sm text-ink/60">
            {asking.copy
              ? choice
                ? 'The copy gets this event’s title, ages, venue and date. A headline you wrote yourself, the design, photo, offer and code stay the same.'
                : 'The copy has no ages, venue or date. Everything else stays the same.'
              : choice ? 'The event’s title, ages, venue and date are filled in for you.' : 'For an offer or news that isn’t about one event.'}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => (asking.copy ? copyFor(asking.copy, choice) : adMaker(choice ? `event=${choice}` : 'new=1'))} disabled={busy !== null || choice === ASK} loading={busy !== null} className="flex-1 sm:flex-none">{asking.copy ? 'Duplicate' : 'Make the ad'}</Button>
            <Button variant="ghost" onClick={() => setAsking(null)} disabled={busy !== null} className="flex-1 sm:flex-none">Cancel</Button>
          </div>
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete this ad?" onClose={() => setDeleting(null)} busy={busy !== null}>
          <p className="mb-4 text-sm text-ink/70">Delete <strong>{deleting.name}</strong>? Pictures you&apos;ve already downloaded or posted aren&apos;t affected. This can&apos;t be undone.</p>
          <div className="flex gap-2">
            <Button variant="danger" onClick={() => remove(deleting)} disabled={busy !== null} loading={busy !== null} className="flex-1 sm:flex-none">Yes, delete</Button>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={busy !== null} className="flex-1 sm:flex-none">Cancel</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;

function AdCard({ ad, busy, disabled, onOpen, onDuplicate, onDelete, onUse }: {
  ad: Ad; busy: boolean; disabled: boolean; onOpen: () => void; onDuplicate: () => void; onDelete: () => void; onUse?: () => void;
}) {
  const [noPicture, setNoPicture] = useState(false);
  const link = 'min-h-[40px] px-1 text-sm font-bold hover:underline disabled:opacity-40';
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-ink/10 bg-white">
      <button type="button" onClick={onOpen} disabled={disabled} aria-label={`Open ${ad.name}`} className="block aspect-[2/1] w-full bg-cream">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!noPicture && <img src={`/api/admin/social-ads/${ad.id}/picture?v=${encodeURIComponent(ad.updatedAt)}`} alt="" loading="lazy" onError={() => setNoPicture(true)} className="block h-full w-full object-cover" />}
      </button>
      <div className="flex flex-1 flex-col p-4">
        <p className="break-words font-bold text-ink">{ad.name}</p>
        <p className="mt-0.5 text-sm text-ink/60">{ad.event ? `#${ad.event.number} · ${ad.event.text}` : 'General ad'}</p>
        <p className="mt-0.5 text-xs text-ink/50">
          Saved {new Date(ad.updatedAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}{ad.by ? ` · by ${ad.by}` : ''}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3">
          {onUse
            ? <Button onClick={onUse} disabled={disabled} loading={busy}>Use for this event</Button>
            : <Button onClick={onOpen} disabled={disabled}>Open</Button>}
          {onUse
            ? <button type="button" onClick={onOpen} disabled={disabled} className={`${link} text-plum`}>Open</button>
            : <button type="button" onClick={onDuplicate} disabled={disabled} className={`${link} text-plum`}>Duplicate</button>}
          <button type="button" onClick={onDelete} disabled={disabled} className={`${link} ml-auto text-coral`}>Delete</button>
        </div>
      </div>
    </div>
  );
}
