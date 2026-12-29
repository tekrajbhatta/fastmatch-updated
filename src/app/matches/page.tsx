'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { ButtonLink } from '@/components/site/button';
import DateTile from '@/components/site/DateTile';
import { AllEventsLink } from '@/components/site/EventGrid';
import EventRows from '@/components/site/EventRows';
import KeepPlace from '@/components/site/KeepPlace';
import { Card, Container, FormCard, NothingHere, PageHero, PageLoader, SectionTitle } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import OtherCities from '@/components/site/OtherCities';
import SessionExpired from '@/components/site/SessionExpired';
import { useMemberEvents } from '@/components/site/useMemberEvents';
import { initialsOf } from '@/components/siteHeaderLayout';
import { eventDateParts } from '@/lib/eventDisplay';
import { eventLabel } from '@/lib/eventLabel';
import { formatEventForViewer, timeZoneForCity } from '@/lib/timezone';
import { dateIn } from '@/lib/zonedTime';

interface Person { id: string; name: string; email: string; mobile: string; badge: number | null }
interface HistoryItem {
  event: { id: string; name: string; startsAt: string; theme: { name: string }; venue: { name: string; address: string | null }; city: { name: string } };
  matchesCalculated: boolean;
  dateMatches: Person[];
  friendMatches: Person[];
}
interface MatchHistory { months: number; history: HistoryItem[]; welcomeOffer: { code: string; description: string } | null }

const SECTION = 'py-[clamp(44px,5vw,76px)]';

/**
 * My Match History: the last six months of events with each one's Date and
 * Friend matches, then the coming events for their age, to view and book.
 */
export default function MatchHistoryPage() {
  const [data, setData] = useState<MatchHistory | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  // Couldn't be loaded (no connection, or the server failed): said, rather
  // than "Loading…" for good, or the page breaking on half an answer.
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    fetch('/api/matches').then(async (r) => {
      if (r.status === 401) { setNeedsLogin(true); return; }
      if (!r.ok) { setLoadFailed(true); return; }
      setData(await r.json());
    }).catch(() => setLoadFailed(true));
  }, []);

  if (!data) {
    return (
      <>
        <PageHero title="My Match History" />
        <div className={`flex-1 bg-mist ${SECTION}`}>
          <Container>
            {/* Middleware keeps logged-out visitors off this page, so a 401 here means a
                session that expired or was rejected. They come back here once they're in. */}
            {needsLogin ? <FormCard className="mx-auto max-w-[520px]"><SessionExpired next="/matches" /></FormCard>
              : loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
              : <PageLoader>Loading your match history…</PageLoader>}
          </Container>
        </div>
      </>
    );
  }

  const { months, history, welcomeOffer } = data;
  const dates = history.reduce((n, h) => n + h.dateMatches.length, 0);
  const friends = history.reduce((n, h) => n + h.friendMatches.length, 0);
  // Only the latest one offers other events: one link is enough.
  const withoutMatches = history.find((h) => h.matchesCalculated && !h.dateMatches.length && !h.friendMatches.length);

  return (
    <>
      {history.length > 0 ? (
        <>
          <PageHero
            eyebrow={`Your last ${months} months`}
            title="My Match History"
            wideLead
            lead={(
              <>
                FastMatch keeps a record of your matches for the last {months} months, so no need for a super memory, saved emails, or lots of little pieces of paper in
                your wallet, handbag or desk drawer.
              </>
            )}
            aside={dates + friends > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {dates > 0 && <Total icon="heart" tone="bg-lilac text-violet">{matches(dates, 'date')}</Total>}
                {friends > 0 && <Total icon="smile" tone="bg-lime text-plum">{matches(friends, 'friend')}</Total>}
              </div>
            )}
          />
          <section aria-label={`Your matches for the past ${months} months`} className="bg-mist py-[clamp(28px,3.6vw,52px)]">
            <Container className="flex flex-col gap-[18px]">
              {history.map((h) => <Night key={h.event.id} item={h} offerEvents={h === withoutMatches} />)}
            </Container>
          </section>
        </>
      ) : (
        <>
          <PageHero title="My Match History" />
          <div className="bg-mist py-[clamp(28px,3.6vw,52px)]">
            <Container>
              <NothingHere title="You have not attended any events recently." action={<ButtonLink href="/events" size="section">See all events<Icon name="arrow-right" size={20} strokeWidth={2.2} /></ButtonLink>}>
                {welcomeOffer && (
                  <span className="mb-3 block">
                    We&apos;d love you to attend one of our FastMatch events&hellip; and as a special offer, we&apos;ll give you{' '}
                    <strong className="font-bold text-ink">{welcomeOffer.description}</strong> your first event. Simply enter{' '}
                    <strong className="whitespace-nowrap rounded-md bg-lime px-1.5 py-0.5 font-extrabold text-plum">{welcomeOffer.code}</strong> in the discount code box when you book.
                  </span>
                )}
                Hope to see you at a FastMatch soon!
              </NothingHere>
            </Container>
          </div>
        </>
      )}
      <NextEvents />
    </>
  );
}

/** "1 date match", "3 friend matches", "4 matches" */
const matches = (n: number, kind = '') => `${n} ${kind ? `${kind} ` : ''}match${n === 1 ? '' : 'es'}`;

function Total({ icon, tone, children }: { icon: IconName; tone: string; children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-3 rounded-full border border-line bg-white py-2.5 pl-2.5 pr-5 text-[17px] font-bold leading-[1.2] text-ink">
      <span aria-hidden="true" className={`flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full ${tone}`}><Icon name={icon} size={20} /></span>
      {children}
    </p>
  );
}

/** One event they were at, and who they matched with. */
function Night({ item: { event, matchesCalculated, dateMatches, friendMatches }, offerEvents }: {
  item: HistoryItem;
  /** A link to the coming events, where there were no matches. */
  offerEvents: boolean;
}) {
  const city = event.city.name;
  const { weekday, day, month } = eventDateParts(event.startsAt, city);
  // Its name and its type, as the results email has them (Gil, item 17). The
  // type is left out when the name says it already.
  const label = eventLabel(event);
  const name = event.name.trim() || label;
  const type = label === name ? '' : event.theme.name.trim();
  const timeZone = timeZoneForCity(city);
  const today = dateIn(event.startsAt, timeZone) === dateIn(new Date(), timeZone);
  const total = dateMatches.length + friendMatches.length;
  const pill = !matchesCalculated ? today && 'Today' : total > 0 && matches(total);

  return (
    <article className="flex flex-col gap-5 rounded-card border border-line bg-white px-5 pb-6 pt-5 shadow-card md:px-[30px] md:pb-[30px] md:pt-[26px]">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3.5 border-b border-line pb-5 md:flex-nowrap">
        <div className="flex min-w-0 items-center gap-[18px]">
          <DateTile weekday={weekday} day={day} month={month} tone="lilac" />
          <div className="flex min-w-0 flex-col gap-0.5 break-words">
            <h2 className="text-step text-ink">{name}<span className="sr-only">, {formatEventForViewer(event.startsAt, city).dateWithYear}</span></h2>
            <p className="leading-[1.4] text-ink-soft">{type && `${type} · `}{event.venue.name}, {city}</p>
          </div>
        </div>
        {pill && <span className="flex-none whitespace-nowrap rounded-full bg-lilac px-[13px] py-2 font-bold leading-none text-plum">{pill}</span>}
      </div>
      {!matchesCalculated ? (
        <p className="flex items-start gap-3 text-[17px] leading-normal text-ink-soft">
          <Icon name="timer" size={22} className="mt-px text-violet" />
          <span><strong className="font-bold text-ink">Not available yet.</strong>{today && ' Matches are worked out after midnight, when choices close.'}</span>
        </p>
      ) : total === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5">
          <p className="text-[17px] leading-normal text-ink-soft">No date or friend matches from this event.</p>
          {offerEvents && <AllEventsLink className="" />}
        </div>
      ) : (
        <div className="grid items-start gap-x-[34px] gap-y-[26px] lg:grid-cols-2">
          <MatchList title="Date matches" icon="heart" mark="bg-lilac text-violet" tint="bg-lilac" people={dateMatches} />
          <MatchList title="Friend matches" icon="smile" mark="bg-lime text-plum" tint="bg-lime-tint" people={friendMatches} />
        </div>
      )}
    </article>
  );
}

const CONTACT = 'inline-flex min-h-[44px] min-w-0 items-center gap-2 rounded-sm font-semibold leading-[1.3] text-violet underline underline-offset-4 transition-colors hover:text-violet-hover focus-ring max-md:tracking-[-0.015em] md:min-h-[30px]';

/** One too long for its line goes on after the @. */
function Email({ address }: { address: string }) {
  const at = address.lastIndexOf('@') + 1;
  return <span className="min-w-0 [overflow-wrap:anywhere]">{address.slice(0, at)}<wbr />{address.slice(at)}</span>;
}

function MatchList({ title, icon, mark, tint, people }: { title: string; icon: IconName; mark: string; tint: string; people: Person[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="flex items-center gap-2.5 text-[17px] font-bold leading-[1.3] text-ink">
        <span aria-hidden="true" className={`flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full ${mark}`}><Icon name={icon} size={18} /></span>
        {title}
      </h3>
      {people.length === 0 ? (
        <p className="pt-1 leading-[1.55] text-ink-soft lg:pt-4">No {title.toLowerCase()} from this event.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {people.map((p) => (
            <li key={p.id} className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1 rounded-[18px] px-3.5 pb-2.5 pt-4 md:items-start md:p-4 ${tint}`}>
              <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full bg-white font-extrabold leading-none text-plum md:row-span-2">{initialsOf(p.name)}</span>
              <p className="flex min-w-0 flex-col gap-x-3 gap-y-0.5 md:flex-row md:flex-wrap md:items-baseline md:justify-between">
                <strong className="min-w-0 break-words text-title text-ink">{p.name}</strong>
                {p.badge != null && <span className="font-semibold leading-[1.3] text-ink-soft">Badge {p.badge}</span>}
              </p>
              <p className="col-span-2 flex min-w-0 flex-col items-start gap-x-[18px] md:col-span-1 md:flex-row md:flex-wrap">
                <a href={`tel:${p.mobile.replace(/\s/g, '')}`} className={CONTACT}><Icon name="phone" size={16} className="flex-none" />{p.mobile}</a>
                <a href={`mailto:${p.email}`} className={CONTACT}><Icon name="mail" size={16} className="flex-none" /><Email address={p.email} /></a>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The coming events for their age, booked ones first. Upcoming Events has the others too. */
function NextEvents() {
  const { failed, loaded } = useMemberEvents({ withBookings: false });
  return (
    <section aria-labelledby="next-title" className={`flex-1 bg-white ${SECTION}`}>
      <Container className="flex flex-col gap-[26px]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-2">
            <SectionTitle id="next-title">Events suitable for you</SectionTitle>
            {loaded && <p className="text-[17px] leading-normal text-ink-soft">Events in {loaded.where}{loaded.age !== null && ' for your age'}.</p>}
          </div>
          <AllEventsLink className="" />
        </div>
        {failed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card> : !loaded ? <PageLoader>Loading events…</PageLoader> : (
          <>
            {/* The last part of the page to come. */}
            <KeepPlace />
            {loaded.suitable.length > 0
              ? <EventRows events={loaded.suitable} main showCity={loaded.showCity} profileMatch={loaded.age !== null} />
              : <NothingHere title={<>No events in {loaded.where} for your age right now.</>}>Check back soon.</NothingHere>}
            <OtherCities cities={loaded.cities} cityId={loaded.cityId} homeCityId={loaded.homeCityId} onChange={loaded.setCityId} />
          </>
        )}
      </Container>
    </section>
  );
}
