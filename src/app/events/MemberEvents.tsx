'use client';

import type { ReactNode } from 'react';
import BookedTicket from '@/components/site/BookedTicket';
import EventCard from '@/components/site/EventCard';
import { EVENT_CARDS, eventCard } from '@/components/site/EventGrid';
import EventRows from '@/components/site/EventRows';
import KeepPlace from '@/components/site/KeepPlace';
import { Card, Container, NothingHere, PageHero, PageLoader, SectionTitle } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import OtherCities from '@/components/site/OtherCities';
import { useMemberEvents } from '@/components/site/useMemberEvents';
import { nameProblem } from '@/lib/personName';

/** Above and below each part of a member's page. */
const SECTION = 'py-[clamp(44px,5vw,76px)]';

/**
 * Upcoming Events for a member, in the old site's order: what they're booked
 * into, what's on in their city for their age, then the other events there
 * (Gil, item 16). Visitors have their own page (VisitorEvents).
 */
export default function MemberEvents({ name }: { name?: string }) {
  const { failed, loaded } = useMemberEvents({ withBookings: true });
  if (failed) return <MemberEventsFrame name={name}><Card className="mx-auto w-full max-w-md"><LoadFailed /></Card></MemberEventsFrame>;
  if (!loaded) return <MemberEventsFrame name={name}><PageLoader>Loading events…</PageLoader></MemberEventsFrame>;

  const { booked, rows, suitable, other, age, where, showCity, cities, cityId, homeCityId, setCityId } = loaded;
  // Nothing on at all, or it isn't known whose age to go by: one list.
  const split = age !== null && rows.length > 0;

  return (
    <>
      <KeepPlace />
      <Hero name={name}>
        {booked.length > 0 && (
          <section aria-labelledby="booked-title" className="flex flex-col gap-4">
            <h2 id="booked-title" className="text-h2 text-balance text-ink">Events you are currently booked into</h2>
            {booked.map((e) => <BookedTicket key={e.id} event={e} />)}
          </section>
        )}
      </Hero>

      {split && (
        <section aria-labelledby="suitable-title" className={`bg-mist ${SECTION}`}>
          <Container className="flex flex-col gap-[26px]">
            <ListTitle id="suitable-title" title="Events suitable for you">Events in {where} for your age.</ListTitle>
            {suitable.length > 0 ? (
              <div className={EVENT_CARDS}>
                {suitable.map((e, i) => <EventCard key={e.id} event={{ ...eventCard(e), bookHref: `${e.path}#book` }} heading="h3" eager={i < 3} />)}
              </div>
            ) : (
              <NothingHere title={<>No events in {where} for your age right now.</>}>Check back soon, or see the other events below.</NothingHere>
            )}
          </Container>
        </section>
      )}

      {/* One section either way, so the choice of city stays open, and keeps the keyboard, when a city changes what's in it. */}
      <section aria-labelledby="other-title" className={`flex-1 ${split ? 'bg-white' : 'bg-mist'} ${SECTION}`}>
        <Container className="flex flex-col gap-[26px]">
          {split
            ? <ListTitle id="other-title" title="Other events">Events in {where} for other age groups.</ListTitle>
            : <SectionTitle id="other-title">Looking at events in {where}</SectionTitle>}
          {split ? (
            other.length > 0
              ? <EventRows events={other} showCity={showCity} />
              : <p className="rounded-card border border-line bg-white p-[clamp(20px,1.8vw,26px)] text-[17px] leading-normal text-ink-soft">No other events in {where} right now.</p>
          ) : (
            rows.length > 0
              ? <EventRows events={rows} main showCity={showCity} />
              : <NothingHere title={<>No upcoming events in {where} right now.</>}>Check back soon.</NothingHere>
          )}
          <OtherCities cities={cities} cityId={cityId} homeCityId={homeCityId} onChange={setCityId} />
        </Container>
      </section>
    </>
  );
}

/** The page before its lists are there. */
export function MemberEventsFrame({ name, children }: { name?: string; children: ReactNode }) {
  return (
    <>
      <Hero name={name} />
      <div className={`flex-1 bg-mist ${SECTION}`}><Container>{children}</Container></div>
    </>
  );
}

function Hero({ name, children }: { name?: string; children?: ReactNode }) {
  // Their first name, unless what they typed isn't one (an email address, say).
  const first = name?.trim().split(/\s+/)[0] ?? '';
  return (
    <PageHero eyebrow={first && !nameProblem(first) ? `Welcome back, ${first}` : 'Welcome back'} title="Upcoming Events" lead="Find a speed dating event near you.">
      {children}
    </PageHero>
  );
}

function ListTitle({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <SectionTitle id={id}>{title}</SectionTitle>
      <p className="text-[17px] leading-normal text-ink-soft">{children}</p>
    </div>
  );
}
