'use client';

import { Tick } from '@/components/ui';
import { FieldError } from '@/components/site/form';
import { GROUP_DISCOUNT_PER_FRIEND } from '@/lib/bookingPrice';
import { RATING_AUDIENCE_OPTIONS, type RatingAudience } from '@/lib/ratingAudience';
import { NO_MATCHES_SWITCH_MESSAGE } from '@/lib/eventInput';

export interface EventFlags {
  confirmed: boolean;
  fastmatchDiscounts: boolean;
  groupDiscounts: boolean;
  ratingAudience: RatingAudience;
}

/**
 * The event's on/off options, shared by the New event and Edit event forms so
 * the two always offer the same choices.
 */
export default function EventFlagFields({ value, onChange, noMatchesLock, audienceError }: {
  value: EventFlags;
  onChange: (patch: Partial<EventFlags>) => void;
  /** Edit event, once check-in has opened: whether the event as saved has no
   * check-in or matches. Switching to or from that is then refused, so those
   * choices are greyed out (src/lib/eventInput.ts). */
  noMatchesLock?: { savedNoMatches: boolean } | null;
  audienceError?: string;
}) {
  return (
    <>
      <Tick
        checked={value.confirmed}
        onChange={(e) => onChange({ confirmed: e.target.checked })}
        label="Event confirmed"
        hint="Tick once the venue is locked in and enough people are coming. Shows purple instead of orange on the events list in its final week."
      />
      <Tick
        checked={value.fastmatchDiscounts}
        onChange={(e) => onChange({ fastmatchDiscounts: e.target.checked })}
        label="FastMatch Discounts"
        hint="Shows the discount code box on the event page. Untick to stop codes being used for this event."
      />
      <Tick
        checked={value.groupDiscounts}
        onChange={(e) => onChange({ groupDiscounts: e.target.checked })}
        label="Group Discounts"
        hint={`Lets members bring friends when they book, with $${GROUP_DISCOUNT_PER_FRIEND} off for each friend.`}
      />
      {/* Who appears on each member's check-in list, to rate (Gil). */}
      <fieldset className="mt-2 min-w-0">
        <legend className="mb-2 font-bold leading-[1.2] text-ink">On the night, members see and rate</legend>
        <div className="flex flex-col gap-2.5">
          {RATING_AUDIENCE_OPTIONS.map((o) => {
            const locked = !!noMatchesLock && (o.value === 'NO_MATCHES') !== noMatchesLock.savedNoMatches;
            return (
              <label key={o.value} className={`flex items-start gap-3 rounded-field border-[1.5px] px-4 py-3 transition-colors has-[:focus-visible]:border-violet has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring ${locked ? 'cursor-not-allowed border-dashed border-field bg-mist' : 'cursor-pointer border-field bg-white hover:border-ink has-[:checked]:border-violet has-[:checked]:bg-lilac'}`}>
                <input type="radio" name="ratingAudience" className="mt-0.5 h-5 w-5 flex-none focus:outline-none" disabled={locked} title={locked ? NO_MATCHES_SWITCH_MESSAGE : undefined}
                  checked={value.ratingAudience === o.value} onChange={() => onChange({ ratingAudience: o.value })} />
                <span className="min-w-0">
                  <span className={`font-bold ${locked ? 'text-ink-soft' : 'text-ink'}`}>{o.label}</span>
                  <span className="mt-0.5 block leading-[1.45] text-ink-soft">{o.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
        {noMatchesLock && !audienceError && <p className="mt-2 leading-[1.45] text-ink-soft">{NO_MATCHES_SWITCH_MESSAGE}</p>}
        {audienceError && <div role="alert" className="mt-2"><FieldError>{audienceError}</FieldError></div>}
      </fieldset>
    </>
  );
}
