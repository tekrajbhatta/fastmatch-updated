'use client';

import { useEffect, useState } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { BackLink, Button, Field, Loader, Select, TitleRow } from '@/components/ui';
import { wordButtonClass } from '@/components/site/button';
import { FormError } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import Modal, { ModalActions } from '@/components/Modal';
import { eventLabel } from '@/lib/eventLabel';
import { NETWORK_ERROR } from '@/lib/networkError';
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
  // Copying or deleting didn't work: said at that ad, or in the box that asked.
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  // "Duplicate" and "New ad" ask which event it's for.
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
    if (!res?.ok) { setBusy(null); setError({ id: ad.id, text: !res ? NETWORK_ERROR : typeof data.error === 'string' ? data.error : 'The ad could not be copied. Please try again.' }); return; }
    // The busy button stays until the Ad Maker opens.
    adMaker(`ad=${data.id}`);
  }

  async function remove(ad: Ad) {
    setError(null);
    setBusy(ad.id);
    const res = await fetch(`/api/admin/social-ads/${ad.id}`, { method: 'DELETE' }).catch(() => null);
    setBusy(null);
    if (!res || (!res.ok && res.status !== 404)) { setError({ id: ad.id, text: res ? 'The ad could not be deleted. Please try again.' : NETWORK_ERROR }); return; }
    setDeleting(null);
    setAds((list) => list?.filter((a) => a.id !== ad.id) ?? null);
  }

  const event = eventId ? events.find((e) => e.id === eventId) : undefined;
  const mine = ads?.filter((a) => event && a.event?.id === event.id) ?? [];
  const others = ads?.filter((a) => !event || a.event?.id !== event.id) ?? [];
  // In a box that asks about it, it's said there.
  const problem = (ad: Ad) => (error?.id === ad.id ? error.text : null);
  const card = (ad: Ad, reuse: boolean) => (
    <AdCard key={ad.id} ad={ad} heading={event ? 'h3' : 'h2'} busy={busy === ad.id} disabled={busy !== null} error={asking || deleting ? null : problem(ad)}
      onOpen={() => adMaker(`ad=${ad.id}`)} onDuplicate={() => ask(ad)} onDelete={() => { setError(null); setDeleting(ad); }}
      onUse={reuse && event ? () => copyFor(ad, event.id) : undefined} />
  );

  return (
    <div className="flex flex-col gap-6">
      {event && <BackLink href={`/admin/events/${event.id}`} className="!-mb-2.5">Back to event</BackLink>}
      <TitleRow
        title="Social Ads"
        help={event ? <>For <strong className="font-bold text-ink">{eventText(event)}</strong></> : 'Pictures for Eventbrite, Facebook, Meetup and Instagram. Open one to change it or download it, or duplicate it for another event.'}
      >
        {ads && (
          <Button onClick={() => (event ? adMaker(`event=${event.id}`) : ask(null))}>
            <Icon name="plus" size={19} strokeWidth={2.1} />{event ? 'New ad for this event' : 'New ad'}
          </Button>
        )}
      </TitleRow>

      {failed && <LoadFailed />}
      {!ads && !failed && <Loader label="Loading ads…" />}

      {ads && event && (
        <>
          <section aria-labelledby="this-events-ads" className="flex flex-col gap-4">
            <h2 id="this-events-ads" className="text-step text-ink">This event’s ads</h2>
            {mine.length ? <Grid>{mine.map((a) => card(a, false))}</Grid> : <NothingHere title="No ads for this event yet">Make a new one{others.length ? ', or use one of your other ads below' : ''}.</NothingHere>}
          </section>
          {others.length > 0 && (
            <section aria-labelledby="other-ads" className="mt-4 flex flex-col gap-4">
              <div>
                <h2 id="other-ads" className="text-step text-ink">Your other ads</h2>
                <p className="mt-1 max-w-[52em] leading-normal text-ink-soft">“Use for this event” makes a copy with this event’s title, ages, venue and date. The design, photo, offer and code stay the same, and the first ad doesn’t change.</p>
              </div>
              <Grid>{others.map((a) => card(a, true))}</Grid>
            </section>
          )}
        </>
      )}
      {ads && !event && (others.length ? <Grid>{others.map((a) => card(a, false))}</Grid> : <NothingHere title="No saved ads yet">Make one, then press Save in the Ad Maker to keep it here.</NothingHere>)}

      {asking && (
        <Modal title={asking.copy ? 'Duplicate this ad' : 'New ad'} onClose={() => setAsking(null)} busy={busy !== null}>
          <Field label="Which event is it for?" className="mt-5">
            <Select value={choice} onChange={(e) => setChoice(e.target.value)} disabled={busy !== null}>
              {choice === ASK && <option value={ASK}>Choose an event…</option>}
              <option value="">No event (a general ad)</option>
              {upcoming.map((e) => <option key={e.id} value={e.id}>{eventText(e)} · {e.venue.name}</option>)}
            </Select>
          </Field>
          <p className="leading-normal text-ink-soft">
            {asking.copy
              ? choice
                ? 'The copy gets this event’s title, ages, venue and date. A headline you wrote yourself, the design, photo, offer and code stay the same.'
                : 'The copy has no ages, venue or date. Everything else stays the same.'
              : choice ? 'The event’s title, ages, venue and date are filled in for you.' : 'For an offer or news that isn’t about one event.'}
          </p>
          {asking.copy && problem(asking.copy) && <FormError className="mt-4">{problem(asking.copy)}</FormError>}
          <ModalActions>
            <Button variant="ghost" onClick={() => setAsking(null)} disabled={busy !== null}>Cancel</Button>
            <Button onClick={() => (asking.copy ? copyFor(asking.copy, choice) : adMaker(choice ? `event=${choice}` : 'new=1'))} disabled={busy !== null || choice === ASK} loading={busy !== null}>{asking.copy ? 'Duplicate' : 'Make the ad'}</Button>
          </ModalActions>
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete this ad?" onClose={() => setDeleting(null)} busy={busy !== null}>
          <p className="break-words leading-normal text-ink-soft">Delete <strong className="font-bold text-ink">{deleting.name}</strong>? Pictures you’ve already downloaded or posted aren’t affected. This can’t be undone.</p>
          {problem(deleting) && <FormError className="mt-4">{problem(deleting)}</FormError>}
          <ModalActions>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={busy !== null}>Cancel</Button>
            <Button variant="dangerSolid" onClick={() => remove(deleting)} disabled={busy !== null} loading={busy !== null}>Yes, delete</Button>
          </ModalActions>
        </Modal>
      )}
    </div>
  );
}

const Grid = ({ children }: { children: React.ReactNode }) => <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">{children}</ul>;

function AdCard({ ad, heading: Heading, busy, disabled, error, onOpen, onDuplicate, onDelete, onUse }: {
  ad: Ad; heading: 'h2' | 'h3'; busy: boolean; disabled: boolean; error: string | null; onOpen: () => void; onDuplicate: () => void; onDelete: () => void; onUse?: () => void;
}) {
  const [noPicture, setNoPicture] = useState(false);
  // "Wed 24 Feb, 7:00pm · The Nags Head, Sydney"
  const [when, ...where] = ad.event?.text.split(' · ') ?? [];
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-card border border-line bg-white shadow-card">
      <button type="button" onClick={onOpen} disabled={disabled} aria-label={`Open ${ad.name}`} className="flex aspect-[2/1] w-full items-center justify-center border-b border-line bg-lilac text-violet focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-violet disabled:cursor-not-allowed">
        {noPicture
          ? <Icon name="image" size={40} strokeWidth={1.75} />
          // eslint-disable-next-line @next/next/no-img-element
          : <img src={`/api/admin/social-ads/${ad.id}/picture?v=${encodeURIComponent(ad.updatedAt)}`} alt="" loading="lazy" onError={() => setNoPicture(true)} className="block h-full w-full object-cover" />}
      </button>
      <div className="flex flex-1 flex-col px-5 pb-4 pt-5 sm:px-[22px]">
        <Heading className="break-words text-[20px] font-extrabold leading-[1.25] tracking-[-0.012em] text-ink">{ad.name}</Heading>
        <ul className="mb-4 mt-2.5 flex flex-col gap-1">
          {ad.event ? <><Fact icon="calendar">#{ad.event.number} · {when}</Fact><Fact icon="pin">{where.join(' · ')}</Fact></> : <Fact icon="tag">General ad</Fact>}
          <Fact icon="check">
            Saved {new Date(ad.updatedAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}{ad.by ? ` · by ${ad.by}` : ''}
          </Fact>
        </ul>
        <div className="mt-auto border-t border-line pt-3.5">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            {onUse
              ? <Button variant="helper" onClick={onUse} disabled={disabled} loading={busy}>Use for this event</Button>
              : <Button variant="helper" onClick={onOpen} disabled={disabled}>Open</Button>}
            {onUse
              ? <button type="button" onClick={onOpen} disabled={disabled} className={wordButtonClass()}>Open</button>
              : <button type="button" onClick={onDuplicate} disabled={disabled} className={wordButtonClass()}>Duplicate</button>}
            <button type="button" onClick={onDelete} disabled={disabled} className={`${wordButtonClass(true)} ml-auto`}>Delete</button>
          </div>
          {error && <FormError className="mt-3">{error}</FormError>}
        </div>
      </div>
    </li>
  );
}

const Fact = ({ icon, children }: { icon: IconName; children: React.ReactNode }) => (
  <li className="flex items-start gap-2.5 leading-[1.45] text-ink-soft">
    <Icon name={icon} size={17} className="mt-[3px] text-violet" />
    <span className="min-w-0 break-words">{children}</span>
  </li>
);
