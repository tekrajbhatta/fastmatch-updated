'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Icon, type IconName } from '@/components/Icon';
import { Card, Figure, Loader, BackLink, TableCard, TitleRow } from '@/components/ui';
import Gone from '@/components/admin/Gone';
import { FormError, SearchInput } from '@/components/site/form';
import { timeZoneForCity } from '@/lib/timezone';
import { useNarrowerThan } from '@/lib/useMediaQuery';
import { CHOICE_KINDS, type ChoiceKind, type MatchesView, type PersonRow, type ViewPerson } from '@/lib/matchesView';

interface Data extends MatchesView {
  event: {
    id: string; number: number; name: string; theme: string; startsAt: string; city: string;
    matchesCalculated: boolean; matchesCalculatedAt: string | null; ratingAudience: 'OPPOSITE_GENDER' | 'EVERYONE' | 'NO_MATCHES';
  };
  checkedIn: number;
  sentChoices: number;
}

// The icons are the ones members see when they choose, and on My Match History.
const KIND: Record<ChoiceKind, { label: string; icon: IconName; mark: string }> = {
  DATE: { label: 'Date', icon: 'heart', mark: 'bg-blush text-match' },
  FRIEND: { label: 'Friend', icon: 'smile', mark: 'bg-lime text-plum' },
  NO: { label: 'Not interested', icon: 'close', mark: 'bg-ink/[.08] text-ink-soft' },
};
const who = (p: ViewPerson) => `${String(p.badge).padStart(2, '0')} ${p.name}`;

/**
 * "Matches and choices" (Gil, 4 Oct): who matched with whom, and everyone's
 * Date / Friend / Not interested choices, both ways — for checking a member's question
 * about their results. Private: only admins can open it.
 */
export default function EventMatchesPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState<'refused' | 'unreachable' | null>(null);
  const [search, setSearch] = useState('');
  // The table's five columns of names fit from here on; narrower, one card per person.
  const asCards = useNarrowerThan(1024);

  useEffect(() => {
    fetch(`/api/admin/events/${eventId}/matches`)
      .then(async (r) => { if (r.ok) setData(await r.json()); else setFailed('refused'); })
      .catch(() => setFailed('unreachable'));
  }, [eventId]);

  if (failed === 'unreachable') return <Gone why="unreachable" />;
  if (failed) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink href={`/admin/events/${eventId}`} className="!-mb-2.5">Back to event</BackLink>
        <TitleRow title="Matches and choices" />
        <FormError>The matches could not be loaded.</FormError>
      </div>
    );
  }
  if (!data) return <Loader label="Loading matches and choices…" />;

  const tz = timeZoneForCity(data.event.city);
  const when = new Date(data.event.startsAt).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: tz });
  const words = search.trim().toLowerCase();
  const rows = words ? data.rows.filter((r) => `${String(r.badge).padStart(2, '0')} ${r.name}`.toLowerCase().includes(words)) : data.rows;

  const { event, pairs } = data;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={`/admin/events/${eventId}`} className="!-mb-2.5">Back to event</BackLink>
      <TitleRow
        title="Matches and choices"
        help={(
          <>
            <strong className="font-bold text-ink">#{event.number} {event.theme} · {event.name}&nbsp;· <span className="whitespace-nowrap">{when}, {event.city}</span></strong><br />
            Private: for checking a member&apos;s question about their results. Members only ever see their own matches.
            {event.ratingAudience === 'OPPOSITE_GENDER' ? ' Members rated the opposite gender only.'
              : event.ratingAudience === 'NO_MATCHES' ? ' This event has no check-in or matches.' : ' Members could rate everyone.'}
          </>
        )}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Figure icon="users" value={data.checkedIn} label="Checked in" />
        <Figure icon="send" value={data.sentChoices} label="Sent their choices" />
        <Figure
          icon="timer"
          value={<span className="text-[20px]">{!event.matchesCalculated ? 'Not worked out yet'
            : event.matchesCalculatedAt ? new Date(event.matchesCalculatedAt).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: tz })
            : 'Worked out'}</span>}
          label={event.matchesCalculatedAt && event.matchesCalculated ? 'Results worked out' : 'Results'}
        />
      </div>

      <Card>
        <h2 className="mb-3 text-h2-admin text-ink">Matches</h2>
        {!event.matchesCalculated ? (
          <p className="leading-[1.45] text-ink-soft">Results are worked out after midnight (the event city&apos;s time), or with “Work out results now” on the event page. The choices so far are below.</p>
        ) : pairs.DATE.length + pairs.FRIEND.length === 0 ? (
          <p className="text-ink-soft">No mutual matches at this event.</p>
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
            {(['DATE', 'FRIEND'] as const).map((k) => (
              <div key={k}>
                <h3 className="mb-2 flex items-center gap-2.5 text-title text-ink"><Mark kind={k} />{KIND[k].label} matches ({pairs[k].length})</h3>
                {pairs[k].length === 0 ? <p className="text-ink-soft">None</p> : (
                  <ul className="space-y-1 break-words leading-[1.45] text-ink">
                    {pairs[k].map(([a, b]) => <li key={`${a.id}-${b.id}`}>{who(a)} &amp; {who(b)}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <section aria-labelledby="choices-title" className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="choices-title" className="text-h2-admin text-ink">Everyone&apos;s choices</h2>
          {data.rows.length > 0 && (
            <SearchInput low value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a member (name or number)" aria-label="Find a member (name or number)" className="w-full sm:w-[340px]" />
          )}
        </div>
        {data.rows.length === 0 ? <Card><p className="text-ink-soft">Nobody has checked in yet.</p></Card>
          : rows.length === 0 ? <Card><p role="status" className="text-ink-soft">Nobody matches “{search}”.</p></Card>
          : asCards ? (
            <ul className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-2">
              {rows.map((r) => (
                <li key={r.id} className="flex flex-col gap-3 rounded-admin border border-line bg-white p-4 text-ink-soft shadow-flat">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 min-w-[40px] flex-none items-center justify-center rounded-full bg-lilac px-1.5 font-extrabold leading-none text-plum">{String(r.badge).padStart(2, '0')}</span>
                    <div className="min-w-0 flex-1 break-words leading-[1.4]"><h3 className="text-title text-ink">{r.name}</h3><p>{gender(r)}</p></div>
                  </div>
                  <dl className="flex flex-col gap-3 leading-[1.45]">
                    <div><dt className="mb-1 font-bold text-ink">Chose</dt><dd><Choices groups={r.chose} empty="No choices sent" /></dd></div>
                    <div><dt className="mb-1 font-bold text-ink">Was chosen by</dt><dd><Choices groups={r.chosenBy} empty="Nobody chose them" /></dd></div>
                    <div><dt className="mb-1 font-bold text-ink">Matches</dt><dd><Matched r={r} calculated={event.matchesCalculated} /></dd></div>
                  </dl>
                </li>
              ))}
            </ul>
          ) : (
            <TableCard>
              <table className="admin-table" aria-label="Everyone's choices">
                <thead>
                  <tr>
                    <th scope="col" className="w-[6%]">#</th>
                    <th scope="col" className="w-[16%]">Name</th>
                    <th scope="col" className="w-[26%]">Chose</th>
                    <th scope="col" className="w-[26%]">Was chosen by</th>
                    <th scope="col">Matches</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="[&>*]:align-top">
                      <td>{String(r.badge).padStart(2, '0')}</td>
                      <th scope="row"><span className="block break-words font-bold text-ink">{r.name}</span>{gender(r)}</th>
                      <td><Choices groups={r.chose} empty="No choices sent" /></td>
                      <td><Choices groups={r.chosenBy} empty="Nobody chose them" /></td>
                      <td><Matched r={r} calculated={event.matchesCalculated} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
          )}
      </section>
    </div>
  );
}

const gender = (p: ViewPerson) => (p.gender === 'MALE' ? 'Male' : 'Female');

/** The small round icon of a kind of choice. */
function Mark({ kind }: { kind: ChoiceKind }) {
  return <span aria-hidden="true" className={`flex h-6 w-6 flex-none items-center justify-center rounded-full ${KIND[kind].mark}`}><Icon name={KIND[kind].icon} size={14} strokeWidth={2.4} /></span>;
}

function Choices({ groups, empty }: { groups: Partial<Record<ChoiceKind, ViewPerson[]>>; empty: string }) {
  const kinds = CHOICE_KINDS.filter((k) => groups[k]?.length);
  if (!kinds.length) return <span>{empty}</span>;
  return (
    <ul className="flex flex-col gap-1.5">
      {kinds.map((k) => (
        <li key={k} className="flex items-start gap-2">
          <Mark kind={k} />
          <span className="min-w-0 break-words pt-px"><strong className="font-bold text-ink">{KIND[k].label}:</strong> {groups[k]!.map(who).join(', ')}</span>
        </li>
      ))}
    </ul>
  );
}

function Matched({ r, calculated }: { r: PersonRow; calculated: boolean }) {
  return calculated ? <Choices groups={r.matches} empty="No matches" /> : <span>Not worked out yet</span>;
}
