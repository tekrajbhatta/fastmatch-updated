'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { ArrowLink, Button, chipClass, linkClass } from '@/components/site/button';
import EventGrid, { type ListedEvent } from '@/components/site/EventGrid';
import { Field, SearchInput, SelectInput, TextInput } from '@/components/site/form';
import KeepPlace from '@/components/site/KeepPlace';
import { Container, Eyebrow, NothingHere } from '@/components/site/layout';
import NoEvents from '@/components/site/NoEvents';
import { filterChoices, filterEvents, filtersOn, NO_FILTERS, usableFilters, type EventFilters } from '@/lib/eventFilters';

// The filters are kept with this page's place in the browser's history, so
// they're as they were after opening an event and coming back. Not in the
// address: that would tell the Meta Pixel the age someone typed.
const KEPT = 'eventFilters';
interface Kept { wanted: EventFilters; open: boolean }

/** Upcoming Events for someone who isn't logged in: every event, with filters. Members have their own page (MemberEvents.tsx). */
export default function VisitorEvents({ events, city = '', visit }: {
  events: ListedEvent[];
  /** From a link to /events?city=… */
  city?: string;
  /** The list this visit came with. A click on a link to this page, while on it, brings a new one. */
  visit?: ListedEvent[];
}) {
  const [wanted, setWanted] = useState<EventFilters>({ ...NO_FILTERS, city });
  // A phone's filter panel.
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    // Nothing is kept yet with such a click, so it starts again with every event.
    const kept: Kept | undefined = window.history.state?.[KEPT];
    setWanted({ ...NO_FILTERS, city, ...kept?.wanted });
    setOpen(!!kept?.open);
  }, [city, visit]);
  useEffect(() => {
    // Once they stop typing: Safari allows only so many of these.
    const save = setTimeout(() => window.history.replaceState({ ...window.history.state, [KEPT]: { wanted, open } satisfies Kept }, ''), 200);
    return () => clearTimeout(save);
  }, [wanted, open]);
  const choose = (change: Partial<EventFilters>) => setWanted((was) => ({ ...was, ...change }));
  const toList = () => list.current?.focus({ preventScroll: true });

  const choices = filterChoices(events);
  const filters = usableFilters(wanted, choices);
  const on = filtersOn(filters);
  const shown = filterEvents(events, filters);
  const count = `${on ? `${shown.length} of ` : ''}${events.length} event${events.length === 1 ? '' : 's'}`;
  // They all are today. Once one isn't, the heading leaves the city out.
  const allInSydney = events.every((e) => e.city === 'Sydney');
  // With the advice under the list, or straight after it when there's nothing to choose between.
  const moreToRead = (
    <p className="flex flex-wrap items-center gap-x-7 text-[17px] leading-[1.6] text-ink-soft">
      <span>New to speed dating? <Link href="/how-speed-dating-works" className={linkClass}>See what to expect</Link></span>
      <ArrowLink href="/speed-dating-over-40s-sydney" className="text-base">Over 40s and 50s</ArrowLink>
    </p>
  );

  return (
    <>
      <KeepPlace />
      <section aria-labelledby="events-title" className="bg-white">
        <Container className="flex flex-col gap-3.5 pb-6 pt-7 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-x-12 md:gap-y-6 md:py-[clamp(48px,5vw,80px)]">
          <div className="flex min-w-0 flex-col gap-3 md:flex-[1_1_560px] md:gap-4">
            <Eyebrow>Book a seat</Eyebrow>
            <h1 id="events-title" className="text-balance text-[clamp(36px,10.6vw,44px)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink md:text-[clamp(46px,calc(7.3vw-33px),72px)] md:leading-none">
              Upcoming Speed Dating &amp; Singles Events{allInSydney && ' in Sydney'}
            </h1>
            <p className="max-w-[34em] text-[19px] leading-normal text-ink-soft md:text-balance">
              Every event is for a set age group. Find one that includes your age, check the date and venue, and book online.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3">
            {/* A phone has the number on its Filters button. */}
            {events.length > 0 && (
              <p aria-hidden="true" className="inline-flex items-center gap-2.5 rounded-full bg-lilac py-2.5 pl-2.5 pr-[18px] text-[17px] font-extrabold leading-none text-plum max-md:hidden">
                <span className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full bg-lime"><Icon name="calendar" size={17} /></span>
                {count}
              </p>
            )}
            <p aria-live="polite" className="sr-only">{events.length > 0 && count}</p>
            {/* A little closer on a phone, where it just fits. If it doesn't, it breaks at the dot. */}
            <p className="flex items-center gap-2 font-semibold leading-[1.3] text-ink-soft max-md:gap-[5px] max-md:tracking-[-0.015em]">
              <Icon name="shield-check" size={18} className="text-violet" />
              <span>Confirmed members · <span className="whitespace-nowrap">mutual matches only</span></span>
            </p>
          </div>
        </Container>
      </section>

      <div className="flex-1 bg-mist pb-[clamp(72px,8vw,112px)] pt-5 md:pt-[clamp(40px,4.5vw,64px)]">
        <Container className="flex flex-col gap-5 md:gap-9">
          {events.length > 1 && (
            <div className="rounded-card border border-line bg-white shadow-card">
              <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-controls="event-filters"
                className="flex min-h-[60px] w-full items-center gap-3 rounded-card pl-3 pr-4 text-left text-[17px] font-bold leading-[1.2] text-ink focus-ring md:hidden"
              >
                <span className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-lilac text-plum"><Icon name="filters" size={20} /></span>
                <span className="flex-1">Filters{on > 0 && ` (${on})`}</span>
                <span className="text-base font-semibold text-ink-soft">{count}</span>
                <Icon name="chevron-down" size={20} strokeWidth={2.2} className={`text-violet ${open ? 'rotate-180' : ''}`} />
              </button>
              <form
                id="event-filters"
                role="search"
                aria-label="Filter events"
                noValidate
                // The list has changed already: Enter goes to it, and a phone's keyboard goes away.
                onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) toList(); }}
                onSubmit={(e) => e.preventDefault()}
                className={`${open ? 'flex' : 'hidden'} flex-col gap-5 border-t border-line px-5 pb-[22px] pt-5 md:flex md:border-t-0 md:p-6`}
              >
                <div className="flex flex-wrap items-start gap-x-5 gap-y-4">
                  <Field label="Search" className="flex-[2_1_360px] max-md:basis-full">
                    <SearchInput value={filters.search} onChange={(e) => choose({ search: e.target.value })} placeholder="Venue, suburb or keyword" autoComplete="off" enterKeyHint="search" />
                  </Field>
                  {choices.cities.length > 1 && (
                    <Field label="City" className="flex-[1_1_200px]">
                      <SelectInput value={filters.city} onChange={(e) => choose({ city: e.target.value })}>
                        <option value="">All cities</option>
                        {choices.cities.map((c) => <option key={c}>{c}</option>)}
                      </SelectInput>
                    </Field>
                  )}
                  <Field label="Your age" hint="Shows events that include your age" className="flex-[1_1_200px]">
                    <TextInput type="number" inputMode="numeric" min={18} max={99} value={filters.age} onChange={(e) => choose({ age: e.target.value })} placeholder="e.g. 34" autoComplete="off" />
                  </Field>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 flex-wrap gap-x-7 gap-y-4">
                    {choices.months.length > 1 && (
                      <Chips label="Date" all="All dates" options={choices.months} chosen={filters.month} onChoose={(month) => choose({ month })} />
                    )}
                    {choices.types.length > 1 && (
                      <Chips label="Event type" all="All" options={choices.types.map((t) => ({ value: t, label: t }))} chosen={filters.type} onChoose={(type) => choose({ type })} />
                    )}
                  </div>
                  <button type="button" onClick={() => setWanted(NO_FILTERS)} className={`${linkClass} -mx-1.5 min-h-[44px] px-1.5 leading-[1.3] !underline-offset-[5px]`}>Reset filters</button>
                </div>
              </form>
            </div>
          )}
          <section ref={list} aria-label="Events" tabIndex={-1} className="focus:outline-none">
            {events.length === 0 ? (
              <NoEvents isLoggedIn={false} />
            ) : shown.length === 0 ? (
              <NothingHere
                title="No events match those filters."
                action={
                  // The button goes away with the message, so the keyboard's place moves to the list.
                  <Button type="button" variant="helper" size="section" onClick={() => { setWanted(NO_FILTERS); toList(); }}>Reset filters</Button>
                }
              >
                Try another month, clear your age or search for a venue.
              </NothingHere>
            ) : (
              <EventGrid events={shown} />
            )}
          </section>
          {events.length <= 1 && moreToRead}
        </Container>
      </div>

      {events.length > 1 && (
        <section aria-labelledby="choose-title" className="py-section">
          <Container className="flex flex-wrap items-start gap-x-[clamp(40px,6vw,96px)] gap-y-5">
            <h2 id="choose-title" className="min-w-0 flex-[1_1_300px] text-balance text-h2 text-ink">Which event should I choose?</h2>
            <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-4 max-md:basis-full">
              <p className="text-[17px] leading-[1.65] text-ink-soft">
                You can book any event that includes your age. If more than one does, choose the group you&apos;d feel most at home in, or the venue that&apos;s easier to get to. The
                Nocturne is in Surry Hills and The Nag&apos;s Head is in Glebe, both close to the city.
              </p>
              {moreToRead}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}

/** One row of choices, "all" first. One is always on. */
function Chips({ label, all, options, chosen, onChoose }: {
  label: string; all: string; options: { value: string; label: string }[]; chosen: string; onChoose: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="mr-1 font-bold leading-[1.2] text-ink">{label}</span>
      {[{ value: '', label: all }, ...options].map((o) => (
        <button key={o.value} type="button" aria-pressed={chosen === o.value} onClick={() => onChoose(o.value)} className={`${chipClass(chosen === o.value)} max-w-full !whitespace-normal py-1.5 !leading-tight`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
