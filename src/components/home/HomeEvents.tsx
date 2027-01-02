'use client';

import { useState } from 'react';
import { chipClass } from '@/components/site/button';
import EventCard, { type EventCardProps } from '@/components/site/EventCard';
import { EVENT_CARDS } from '@/components/site/EventGrid';
import { AGE_GROUPS, inAgeGroup, type AgeGroup } from '@/lib/eventDisplay';

/** The box round the cards, which the bar at the bottom watches on a phone (HomeBottomBar). */
export const EVENT_CARDS_ID = 'home-event-cards';

interface HomeEvent { id: string; ageMin: number; ageMax: number; card: EventCardProps }

/**
 * The homepage's next three events, and the buttons that show an age group's
 * next three instead. The page gives every upcoming event, already written
 * out; choosing a group only filters them here.
 */
export default function HomeEvents({ events }: { events: HomeEvent[] }) {
  const [group, setGroup] = useState<AgeGroup | null>(null);
  // Only groups with something on, and no buttons when there's nothing to choose between.
  const groups = events.length > 1 ? AGE_GROUPS.filter((g) => events.some((e) => inAgeGroup(e, g))) : [];
  const shown = events.filter((e) => !group || inAgeGroup(e, group)).slice(0, 4);
  const chip = (g: AgeGroup | null, label: string) => (
    <button key={label} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={`${chipClass(group === g)} max-md:px-1.5`}>
      {label}
    </button>
  );

  return (
    <>
      {groups.length > 1 && (
        <div role="group" aria-labelledby="age-group-label" className="grid grid-cols-3 items-center gap-2.5 md:flex md:flex-wrap">
          <span id="age-group-label" className="font-bold leading-[1.2] text-ink md:mr-1.5">Age group</span>
          {chip(null, 'All ages')}
          {groups.map((g) => chip(g, `${g[0]}–${g[1]}`))}
        </div>
      )}
      <p aria-live="polite" className="sr-only">Showing events for {group ? `ages ${group[0]} to ${group[1]}` : 'all ages'}</p>
      {/* A fourth fills the hole where the cards sit two by two: EVENT_CARDS' two columns need 664px, its three 1008px. */}
      <div id={EVENT_CARDS_ID} className="[container-type:inline-size]">
        <div className={`${EVENT_CARDS} [@container_(max-width:663.9px)]:[&>:nth-child(4)]:hidden [@container_(min-width:1008px)]:[&>:nth-child(4)]:hidden`}>
          {shown.map((e) => <EventCard key={e.id} event={e.card} heading="h3" />)}
        </div>
      </div>
    </>
  );
}
