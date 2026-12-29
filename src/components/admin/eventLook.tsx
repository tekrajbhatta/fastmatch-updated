import { Icon } from '@/components/Icon';
import { Badge } from '@/components/ui';
import type { AdminEventGroup } from '@/lib/adminEventGroups';

/*
 * How the admin shows an event: the colour of its row, whether it's on the
 * site, and how many places are taken. For the events list, the event's own
 * page and a series.
 */

/**
 * Gil's colour key, carried over from the old admin: a pale row with a
 * coloured edge, and always a word as well (`word`, under the date). `label`
 * is the key above the list.
 */
export const EVENT_GROUPS: Record<AdminEventGroup, { row: string; edge: string; dot: string; swatch: string; word: string; label: string }> = {
  confirmedNextWeek: {
    row: 'bg-row-confirmed hover:bg-row-confirmed-hover',
    edge: 'shadow-[inset_6px_0_0_theme(colors.row.confirmed.edge)]',
    dot: 'bg-row-confirmed-edge',
    swatch: 'border-row-confirmed-edge bg-row-confirmed',
    word: 'Confirmed',
    label: 'Confirmed event in the next week',
  },
  unconfirmedNextWeek: {
    row: 'bg-row-unconfirmed hover:bg-row-unconfirmed-hover',
    edge: 'shadow-[inset_6px_0_0_theme(colors.row.unconfirmed.edge)]',
    dot: 'bg-row-unconfirmed-edge',
    swatch: 'border-row-unconfirmed-edge bg-row-unconfirmed',
    word: 'Unconfirmed',
    label: 'Unconfirmed event in the next week',
  },
  upcoming: {
    row: 'bg-row-upcoming hover:bg-row-upcoming-hover',
    edge: 'shadow-[inset_6px_0_0_theme(colors.row.upcoming.edge)]',
    dot: 'bg-row-upcoming-edge',
    swatch: 'border-row-upcoming-edge bg-row-upcoming',
    word: 'Upcoming',
    label: 'Upcoming event',
  },
  inactive: {
    row: 'bg-row-inactive hover:bg-row-inactive-hover',
    edge: 'shadow-[inset_6px_0_0_theme(colors.row.inactive.edge)]',
    dot: 'bg-row-inactive-edge',
    swatch: 'border-row-inactive-edge bg-row-inactive',
    word: 'Not saved yet', // or "Cancelled"
    label: 'Cancelled, or a copy not saved yet',
  },
  past: {
    row: 'bg-row-past hover:bg-row-past-hover',
    edge: 'shadow-[inset_6px_0_0_theme(colors.row.past.edge)]',
    dot: 'bg-row-past-edge',
    swatch: 'border-row-past-edge bg-row-past',
    word: 'Past',
    label: 'Past event',
  },
};

/** Public, Not public, Draft or Cancelled. */
export function VisibilityPill({ event: e }: { event: { status: string; draft?: boolean; visibility: string } }) {
  if (e.status === 'CANCELLED') return <Badge tone="red">Cancelled</Badge>;
  if (e.draft) return <Badge tone="amber">Draft</Badge>;
  return e.visibility === 'PUBLIC'
    ? <Badge><Icon name="eye" size={16} strokeWidth={2} />Public</Badge>
    : <Badge tone="muted">Not public</Badge>;
}

/** "3 / 12" over a small bar; with a `label`, larger: "Men booked", "3 of 12". */
export function Seats({ booked, max, label }: { booked: number; max: number; label?: string }) {
  const bar = (
    <span aria-hidden="true" className={`block overflow-hidden rounded-full ${label ? 'h-2.5 bg-ink/10' : 'h-1.5 w-16 bg-ink/[.12]'}`}>
      <span className="block h-full bg-violet" style={{ width: `${max > 0 ? Math.min(100, (booked / max) * 100) : 0}%` }} />
    </span>
  );
  if (!label) return <span className="flex flex-col gap-[7px]"><span className="whitespace-nowrap font-semibold text-ink">{booked} / {max}</span>{bar}</span>;
  return (
    <div className="flex flex-[1_1_184px] flex-col gap-2">
      <p className="flex justify-between gap-3 whitespace-nowrap font-semibold leading-[1.3] text-ink-soft">{label}<strong className="font-bold text-ink">{booked} of {max}</strong></p>
      {bar}
    </div>
  );
}
