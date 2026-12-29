import type { MouseEvent } from 'react';
import { Badge, Tick } from '@/components/ui';

// For a list whose "Edit" opens a form above it: Venues, Discount codes,
// Affiliates, Franchises, Event Types.

/** The card, or the first cell of the row, of the one in the form above. */
export const EDITING = 'bg-row-confirmed shadow-[inset_6px_0_0_theme(colors.violet.DEFAULT)]';

/** In place of its "Edit". */
export const EditingPill = () => <span className="inline-flex items-center rounded-full bg-plum px-[13px] py-2 font-bold leading-none text-white">Editing</span>;

/** A click anywhere on a row or a card does what its first button or link does. */
export function openRow(e: MouseEvent<HTMLElement>) {
  if (!(e.target as Element).closest('a, button')) e.currentTarget.querySelector<HTMLElement>('a, button')?.click();
}

/** Where something with a first and a last day stands today. `ended`: what it's called once it's over. */
export function DatedBadge({ status, from, ended }: { status: 'active' | 'not-started' | 'expired' | 'ended'; from: string; ended: string }) {
  if (status === 'active') return <Badge>Active</Badge>;
  return status === 'not-started' ? <Badge tone="plum">Starts {from}</Badge> : <Badge tone="muted">{ended}</Badge>;
}

/** Tick boxes for the locations something is for. */
export function CityTicks({ cities, ticked, onTick, help }: {
  cities: { id: string; name: string }[]; ticked: string[]; onTick: (id: string, on: boolean) => void; help: string;
}) {
  return (
    <fieldset className="mb-4 min-w-0">
      <legend className="mb-1 font-bold leading-[1.2] text-ink">Locations</legend>
      <div className="grid gap-x-4 [grid-template-columns:repeat(auto-fill,minmax(min(130px,100%),1fr))]">
        {cities.map((c) => <Tick key={c.id} label={<span className="font-normal">{c.name}</span>} checked={ticked.includes(c.id)} onChange={(e) => onTick(c.id, e.target.checked)} />)}
      </div>
      <p className="mt-1 leading-[1.45] text-ink-soft">{help}</p>
    </fieldset>
  );
}
