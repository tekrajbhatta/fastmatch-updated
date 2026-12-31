'use client';

import { useState, useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Card, Loader, TableCard, TitleRow } from '@/components/ui';
import { EVENT_GROUPS, Seats, VisibilityPill } from '@/components/admin/eventLook';
import { NothingHere } from '@/components/site/layout';
import { ButtonLink, buttonClass, linkClass } from '@/components/site/button';
import { Notice } from '@/components/site/form';
import LoadFailed from '@/components/site/LoadFailed';
import Pagination from '@/components/Pagination';
import { adminEventGroup, sortAdminEvents, isInactive, GROUP_ORDER, type AdminEventGroup } from '@/lib/adminEventGroups';
import EventWhen from '@/components/EventWhen';
import { useNarrowerThan } from '@/lib/useMediaQuery';
import { resultsState, RESULTS_LABEL } from '@/lib/eventResults';
import { formatPrice } from '@/lib/price';
import { offeringLabel, priceWithOffering } from '@/lib/eventOffering';

interface AdminEvent {
  id: string;
  number: number;
  name: string;
  venue: { name: string; address: string | null };
  startsAt: string;
  visibility: 'PUBLIC' | 'NOT_PUBLIC';
  status: string;
  confirmed: boolean;
  draft: boolean;
  seriesId: string | null;
  theme: { name: string };
  city: { name: string };
  _count: { bookings: number };
  menBooked: number;
  womenBooked: number;
  maxMen: number;
  maxWomen: number;
  ratingAudience: string;
  // Already returned by GET /api/admin/events (findMany returns every scalar
  // column) — they were simply missing from this interface, so no API change
  // was needed to show the age range.
  ageMin: number;
  ageMax: number;
  // The ticket price (Gil: a Cost column on the events list), and what it
  // includes ("inc one drink"), shown under it (src/lib/eventOffering.ts).
  cost: string | number;
  offering?: string;
  // Results worked out, and all emailed (the "Closed" tag).
  matchesCalculated: boolean;
  matchEmailsSent: boolean;
}

const PER_PAGE = 10;

export default function AdminEventsPage() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [page, setPage] = useState(1);
  // The table's ten columns fit from here on; narrower, one card per event.
  const asCards = useNarrowerThan(1190);
  // Just made on "New event" (?made=<id>): offer Gil's Ad Maker for it, so
  // the social media pictures can be made there and then.
  const [made, setMade] = useState<string | null>(null);

  useEffect(() => {
    setMade(new URLSearchParams(window.location.search).get('made'));
    fetch('/api/admin/events').then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      setEvents(await r.json());
    }).catch(() => setLoadFailed(true)).finally(() => setLoading(false));
  }, []);

  // One "now" for the whole render, so grouping and sorting agree with each
  // other and every row is judged against the same instant.
  const now = new Date();
  const sorted = sortAdminEvents(events, now);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
  // Deleting the last event on the final page would otherwise strand the
  // viewer on an empty one.
  const currentPage = Math.min(page, pageCount);
  const visible = sorted.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
  const madeEvent = made ? events.find((e) => e.id === made) : undefined;

  const href = (e: AdminEvent) => `/admin/events/${e.id}`;
  const group = (e: AdminEvent) => adminEventGroup(new Date(e.startsAt), e.confirmed, now, isInactive(e));

  // In the same order as the groups. Under the cards, where it would push
  // the first event off a phone's screen.
  const key = (
    <ul aria-label="What the colours mean" className="flex flex-wrap gap-x-6 gap-y-2">
      {GROUP_ORDER.map((g) => (
        <li key={g} className="flex items-center gap-[9px] font-semibold leading-[1.4] text-ink-soft">
          <span aria-hidden="true" className={`h-[22px] w-[22px] flex-none rounded-md border border-l-[6px] ${EVENT_GROUPS[g].swatch}`} />
          {EVENT_GROUPS[g].label}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-6">
      <TitleRow title="Events" help="Numbers assign automatically, starting at #1. Times are the event city’s time.">
        <ButtonLink href="/admin/social-ads" variant="secondary" size="card"><Icon name="image" size={19} />Social Ads</ButtonLink>
        <ButtonLink href="/admin/events/new" size="card"><Icon name="plus" size={19} strokeWidth={2.3} />New event</ButtonLink>
      </TitleRow>

      {madeEvent && (
        <Notice tone="good" className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 leading-normal"><b>Event #{madeEvent.number} is saved.</b> Make an ad for it to post on social media?</p>
          <a href={`/admin/social-ads?event=${madeEvent.id}`} className={buttonClass({ variant: 'helper', size: 'sm' })}>Make an ad</a>
        </Notice>
      )}

      {loading ? <Loader label="Loading events…" />
        : loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
        : events.length === 0 ? <NothingHere title="No events yet" action={<ButtonLink href="/admin/events/new" size="card">New event</ButtonLink>} />
        : (
          <>
            {!asCards && key}
            <div>
              {asCards ? (
                <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {visible.map((e) => (
                    <li key={e.id} className={`relative flex flex-col gap-2 rounded-admin border border-line py-4 pl-[22px] pr-4 transition-colors ${EVENT_GROUPS[group(e)].row} ${EVENT_GROUPS[group(e)].edge}`}>
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                        <div className="min-w-0 flex-[1_1_150px] break-words">
                          <p className="leading-[1.4] text-ink-soft">#{e.number} · {e.theme.name}</p>
                          {/* The whole card opens the event. */}
                          <a href={href(e)} className="text-title text-ink after:absolute after:inset-0 after:rounded-admin focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-offset-[3px] focus-visible:after:outline-violet">{e.name}</a>
                        </div>
                        <VisibilityPill event={e} />
                      </div>
                      <div className="flex flex-wrap items-start gap-x-3 gap-y-0.5 leading-[1.4]">
                        <div className="font-bold text-ink"><EventWhen startsAt={e.startsAt} city={e.city.name} /></div>
                        <State event={e} group={group(e)} />
                      </div>
                      <p className="leading-[1.4] text-ink-soft">{e.venue.name}, {e.city.name} · Ages {e.ageMin}–{e.ageMax} · {priceWithOffering(formatPrice(e.cost), e.offering)}</p>
                      <div className="mt-0.5 flex flex-wrap gap-x-6 gap-y-2">
                        <div className="flex items-start gap-2"><span className="text-ink-soft">Men</span><Seats booked={e.menBooked} max={e.maxMen} /></div>
                        <div className="flex items-start gap-2"><span className="text-ink-soft">Women</span><Seats booked={e.womenBooked} max={e.maxWomen} /></div>
                      </div>
                      {e.seriesId && <SeriesLink id={e.seriesId} />}
                    </li>
                  ))}
                </ul>
              ) : (
                <TableCard>
                  <table className="admin-table" aria-label="Events">
                    <thead>
                      <tr>
                        <th scope="col" className="w-[5%]">#</th>
                        <th scope="col" className="w-[18.5%]">Event</th>
                        <th scope="col" className="w-[15.5%]">Date and time</th>
                        <th scope="col" className="w-[13%]">Venue</th>
                        <th scope="col" className="w-[7%]">Ages</th>
                        <th scope="col" className="w-[9%]">Cost</th>
                        <th scope="col" className="w-[7.5%]">Men</th>
                        <th scope="col" className="w-[7.5%]">Women</th>
                        <th scope="col" className="w-[9%]">Visibility</th>
                        <th scope="col" className="w-[8%] text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((e) => (
                        <tr key={e.id} className={`cursor-pointer transition-colors ${EVENT_GROUPS[group(e)].row}`} onClick={() => (window.location.href = href(e))}>
                          <td className={EVENT_GROUPS[group(e)].edge}>#{e.number}</td>
                          <th scope="row">
                            <Two first={e.name}>{e.theme.name}</Two>
                            {e.seriesId && <SeriesLink id={e.seriesId} />}
                          </th>
                          <td><Two first={<span className="whitespace-nowrap"><EventWhen startsAt={e.startsAt} city={e.city.name} /></span>}><State event={e} group={group(e)} /></Two></td>
                          {/* The venue's name only: its address would take over the table. That's on the event's own page and in Venues. */}
                          <td><Two first={e.venue.name}>{e.city.name}</Two></td>
                          <td className="whitespace-nowrap">{e.ageMin}–{e.ageMax}</td>
                          <td className="whitespace-nowrap">
                            <span className="block font-bold text-ink">{formatPrice(e.cost)}</span>
                            {offeringLabel(e.offering) && <span className="block text-sm font-semibold leading-[1.3]">{offeringLabel(e.offering)}</span>}
                          </td>
                          <td><Seats booked={e.menBooked} max={e.maxMen} /></td>
                          <td><Seats booked={e.womenBooked} max={e.maxWomen} /></td>
                          <td><VisibilityPill event={e} /></td>
                          <td className="text-right">
                            {/* The same as clicking the row, for people who
                                don't think to click a table's row. */}
                            <Link href={href(e)} onClick={(ev) => ev.stopPropagation()} className={`${buttonClass({ variant: 'secondary', size: 'sm' })} bg-white/60`}>
                              Manage<span className="sr-only"> event #{e.number}</span>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableCard>
              )}
              {/* Hidden until there is a second page. */}
              {pageCount > 1 && <Pagination page={currentPage} totalPages={pageCount} total={sorted.length} pageSize={PER_PAGE} things="events" onPage={setPage} />}
            </div>
            {asCards && key}
          </>
        )}
    </div>
  );
}

/** Where it stands, in a word beside its colour; once it's closed, whether the results went (Gil, 7 Nov). */
function State({ event: e, group }: { event: AdminEvent; group: AdminEventGroup }) {
  const results = resultsState(e);
  if (results === 'not-all-emailed') {
    return <span className="flex items-start gap-1.5 font-semibold text-error"><Icon name="alert" size={16} strokeWidth={2.2} className="mt-[3px]" />{RESULTS_LABEL[results]}</span>;
  }
  return (
    <span className="flex items-start gap-[7px]">
      <span aria-hidden="true" className={`mt-[7px] h-[9px] w-[9px] flex-none rounded-full ${EVENT_GROUPS[group].dot}`} />
      {results === 'sent' ? RESULTS_LABEL[results] : group === 'inactive' && e.status === 'CANCELLED' ? 'Cancelled' : EVENT_GROUPS[group].word}
    </span>
  );
}

/** A cell with two lines: what it is, and a word more. */
function Two({ first, children }: { first: ReactNode; children: ReactNode }) {
  return (
    <span className="flex flex-col gap-0.5 break-words">
      <span className="font-bold text-ink">{first}</span>
      <span>{children}</span>
    </span>
  );
}

function SeriesLink({ id }: { id: string }) {
  return (
    <Link href={`/admin/events/series/${id}`} onClick={(ev) => ev.stopPropagation()} className={`${linkClass} relative z-[1] self-start whitespace-nowrap`}>
      Part of a series
    </Link>
  );
}
