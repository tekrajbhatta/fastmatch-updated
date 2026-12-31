import type { ReactNode } from 'react';
import Link from 'next/link';
import { Icon, circleClass, type IconName } from '@/components/Icon';
import { ArrowLink, linkClass } from '@/components/site/button';
import DateTile from '@/components/site/DateTile';
import EventPhoto from '@/components/site/EventPhoto';
import { BackLink, Container, SectionTitle } from '@/components/site/layout';
import ZoneNote from '@/components/site/ZoneNote';
import { GROUP_DISCOUNT_PER_FRIEND } from '@/lib/bookingPrice';
import { agesText, eventDateParts, ownName, suburbOf } from '@/lib/eventDisplay';
import { eventDescription, eventPhoto } from '@/lib/eventFallbacks';
import { eventPrice } from '@/lib/price';
import { timeZoneForCity } from '@/lib/timezone';
import { namesCity, venueLineWithCity } from '@/lib/venue';

/** What an event's page shows about it, from the server or from GET /api/events/[id]. */
export interface ShownEvent {
  name: string; description: string | null; photoUrl: string | null; startsAt: string | Date;
  ageMin: number; ageMax: number; cost: string;
  /** What the price includes ("inc one drink"), or null. */
  offering: string | null;
  /** Members can add friends to a booking. */
  groupDiscounts: boolean;
  /** No check-in or matches (a day at the races, say). */
  noMatches: boolean;
  theme: { name: string }; city: { name: string };
  venue: { name: string; address: string | null; logoUrl: string | null; imageUrl: string | null; description: string | null };
}

/**
 * An event's page: the event, its price panel, and more about it. Drawn twice
 * over with the same parts: on the server for a visitor who isn't logged in
 * (EventPreview.tsx), then with the booking in it (EventPage.tsx), so nothing
 * moves when the second takes over.
 */
export default function EventDetails({ event, notice, children, panel, sticky = false, whatToExpect, evenPlaces = false }: {
  event: ShownEvent;
  /** Above the photo: what a member still has to do. */
  notice?: ReactNode;
  /** Under the photo: a member's details and friends. */
  children?: ReactNode;
  /** The price panel, under the price: the code, the total and the button. */
  panel?: ReactNode;
  /** The panel stays in view beside a long left side. */
  sticky?: boolean;
  whatToExpect: boolean;
  /** As many places for women as for men. */
  evenPlaces?: boolean;
}) {
  const city = event.city.name;
  const startsAt = new Date(event.startsAt).toISOString();
  const { weekday, day, month, time } = eventDateParts(startsAt, city);
  const at = new Date(startsAt);
  const timeZone = timeZoneForCity(city);
  const longDate = at.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', timeZone }).replace(',', '');
  const longTime = at.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone }).replace(/\s/g, ' ');
  // The event's own photo and description, or its venue's when it has none.
  const photo = eventPhoto(event);
  const description = eventDescription(event);
  const name = ownName(event);
  const suburb = suburbOf(event.venue.address, city);

  return (
    <>
      <section aria-labelledby="event-title" className="bg-white">
        <Container className="pb-[clamp(40px,5vw,72px)] pt-[clamp(18px,2vw,28px)]">
          <BackLink href="/events" label="Back to upcoming events" className="!my-0" />
          <div className="mt-2 flex flex-col gap-x-[clamp(32px,4vw,56px)] gap-y-7 md:mt-3.5 min-[1080px]:flex-row">
            <div className="flex min-w-0 flex-col gap-3.5 min-[1080px]:flex-[1.7_1_560px]">
              {/* One heading, in two sizes: "Speed dating in Sydney, Ages 45 to 60". */}
              <h1 id="event-title" className="flex flex-col gap-3.5 break-words">
                <span className="text-base font-extrabold uppercase leading-tight tracking-[0.07em] text-violet">{event.theme.name.trim()} in {city}<span className="sr-only">,</span></span>{' '}
                <span className="text-h1 text-balance text-ink">{agesText(event)}</span>
              </h1>
              {name && <p className="break-words text-card text-ink">{name}</p>}
              <div className="flex flex-col gap-1 text-[18.5px] leading-normal text-ink-soft">
                <p className="flex items-start gap-2"><Icon name="calendar" size={20} strokeWidth={1.9} className="mt-1 text-violet" /><span className="min-w-0">{longDate}, {longTime}<ZoneNote startsAt={startsAt} city={city} /></span></p>
                <p className="flex items-start gap-2"><Icon name="pin" size={20} strokeWidth={1.9} className="mt-1 text-violet" /><span className="min-w-0 break-words">{venueLineWithCity(event.venue, city)}</span></p>
              </div>
              {notice}
              {/* Nothing in its place when neither the event nor its venue has one. */}
              {photo && (
                <EventPhoto src={photo} alt={`${event.theme.name}, ${event.name}`} fill={!children}>
                  <span className="whitespace-nowrap rounded-full bg-lime px-[13px] py-2 font-extrabold text-plum">{weekday} {day} {month} · {time}<ZoneNote startsAt={startsAt} city={city} /></span>
                  <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full bg-night/[.86] px-3 py-2 font-bold text-white"><Icon name="pin" size={16} strokeWidth={2.2} />{suburb}</span>
                </EventPhoto>
              )}
              {children && <div className="mt-2 flex flex-col gap-5">{children}</div>}
            </div>

            {/* The Book buttons in the members' list and the bar at the bottom lead here (#book). */}
            <aside
              id="book"
              aria-label="Date, price and booking"
              tabIndex={-1}
              className={`flex min-w-0 scroll-mt-4 flex-col gap-[18px] rounded-panel border border-line bg-white p-[clamp(22px,2.2vw,30px)] shadow-card focus:outline-none min-[1080px]:flex-[1_1_340px] ${
                sticky ? 'min-[1080px]:sticky min-[1080px]:top-[calc(var(--header-h)+20px)] min-[1080px]:self-start' : ''
              }`}
            >
              <div className="flex items-center gap-4">
                <DateTile weekday={weekday} day={day} month={month} />
                <div className="flex min-w-0 flex-col gap-[3px]">
                  <p className="text-xl font-extrabold leading-[1.2] tracking-[-0.012em] text-ink">{longDate}</p>
                  <p className="leading-[1.55] text-ink-soft">{longTime}<ZoneNote startsAt={startsAt} city={city} /></p>
                </div>
              </div>
              <dl className="border-b border-line">
                <PanelRow label="Ages">{event.ageMin} to {event.ageMax}</PanelRow>
                <PanelRow label="Venue">{event.venue.name}, {suburb}</PanelRow>
              </dl>
              <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="sr-only">Ticket price </span>
                <span className="text-[44px] font-extrabold leading-none tracking-[-0.035em] text-ink">{eventPrice(event.cost)}</span>
                {event.offering && <span className="font-semibold leading-[1.3] text-ink-soft">{event.offering}</span>}
              </p>
              {panel}
            </aside>
          </div>
        </Container>
      </section>

      <section aria-label="More about this event" className="bg-mist py-[clamp(48px,5.5vw,84px)]">
        <Container className="flex flex-wrap items-start gap-x-[clamp(32px,5.5vw,84px)] gap-y-10">
          <div className={`flex min-w-0 flex-[1_1_440px] flex-col gap-4 max-md:basis-full ${whatToExpect ? '' : 'max-w-[680px]'}`}>
            <SectionTitle>About this event</SectionTitle>
            {description && <Description text={description} />}
            <Venue venue={event.venue} city={city} />
          </div>
          {whatToExpect && <WhatToExpect evenPlaces={evenPlaces} />}
        </Container>
      </section>

    </>
  );
}

function PanelRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-t border-line py-3 leading-[1.45]">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="min-w-0 break-words text-right font-bold text-ink">{children}</dd>
    </div>
  );
}

/** The event's text as it was typed, line breaks and all. Its first paragraph is larger. */
function Description({ text }: { text: string }) {
  const [first, ...rest] = text.replace(/\r\n?/g, '\n').split(/\n[^\S\n]*\n\s*/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="flex max-w-[660px] flex-col gap-4 whitespace-pre-line break-words text-pretty">
      <p className="text-[19px] font-semibold leading-normal text-ink">{first}</p>
      {rest.map((p, i) => <p key={i} className="text-[17px] leading-[1.65] text-ink-soft">{p}</p>)}
    </div>
  );
}

/** The venue's name and address, with its logo. */
function Venue({ venue, city }: { venue: ShownEvent['venue']; city: string }) {
  const address = venue.address?.trim();
  const where = address ? (namesCity(address, city) ? address : `${address}, ${city}`) : namesCity(venue.name, city) ? null : city;
  return (
    <div className="mt-2 flex items-center gap-4 rounded-admin border border-line bg-white py-4 pl-4 pr-[18px]">
      {venue.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={venue.logoUrl} alt="" className="h-20 w-16 flex-none rounded-xl object-contain" />
      ) : (
        <span aria-hidden="true" className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name="store" size={26} /></span>
      )}
      <div className="flex min-w-0 flex-col gap-[3px] break-words">
        <h3 className="text-[19px] font-extrabold leading-tight tracking-[-0.006em] text-ink">{venue.name}</h3>
        {where && <p className="leading-[1.45] text-ink-soft">{where}</p>}
      </div>
    </div>
  );
}

const EXPECT: { icon: IconName; title: string; body: ReactNode; ifEven?: string }[] = [
  { icon: 'qr-code', title: 'Arriving', body: "Come at least 10 minutes before the start. Scan the QR code at the venue to check in, and you'll see your number for the event. Check-in opens an hour before." },
  { icon: 'timer', title: 'Your conversations', body: "You'll meet people one at a time, for five minutes each.", ifEven: " There's the same number of places for women and men." },
  { icon: 'lock', title: 'Your choices', body: "After each conversation, choose Date, Friend or No on your phone. There's no app to download, and other guests only find out if you match. Send your choices before midnight." },
  { icon: 'heart', title: 'Your matches', body: "We email your results after midnight. If it's mutual, you each get the other's name, mobile and email." },
  { icon: 'smile', title: 'What to wear', body: "It's entirely up to you. Smart casual is always a safe bet." },
  {
    icon: 'calendar', title: 'If your plans change',
    body: <><Link href="/contact" className={linkClass}>Email us</Link> at least 7 days before and we&apos;ll refund your ticket, less a $5 administration fee. After that, you can ask to move to another event up to 48 hours before. If we cancel the event, you get a full refund.</>,
  },
];

function WhatToExpect({ evenPlaces }: { evenPlaces: boolean }) {
  return (
    <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5 max-md:basis-full">
      <SectionTitle>What to expect</SectionTitle>
      <ul className="flex flex-col">
        {EXPECT.map(({ icon, title, body, ifEven }) => (
          <li key={title} className="flex items-start gap-4 border-t border-line py-[18px]">
            <span aria-hidden="true" className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${circleClass(icon)}`}><Icon name={icon} size={24} /></span>
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="text-[19px] font-extrabold leading-tight tracking-[-0.006em] text-ink">{title}</h3>
              <p className="leading-[1.55] text-ink-soft">{body}{evenPlaces && ifEven}</p>
            </div>
          </li>
        ))}
      </ul>
      <ArrowLink href="/how-speed-dating-works" className="self-start">See how speed dating works</ArrowLink>
    </div>
  );
}

/** Under the button, for a visitor who isn't logged in: what happens next, and that friends can come. */
export function VisitorNotes({ event }: { event: Pick<ShownEvent, 'cost' | 'groupDiscounts'> }) {
  const notes = [
    `New to FastMatch? You'll sign up free first${Number(event.cost) > 0 ? ', then pay securely by card' : ''}.`,
    ...(event.groupDiscounts ? [`Bring friends: add them to your booking and get $${GROUP_DISCOUNT_PER_FRIEND} off for each one.`] : []),
  ];
  return (
    <ul className="flex flex-col gap-2.5">
      {notes.map((note) => (
        <li key={note} className="flex items-start gap-2.5 font-semibold leading-[1.45] text-ink">
          <span aria-hidden="true" className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name="check" size={14} strokeWidth={2.6} /></span>
          <span className="min-w-0">{note}</span>
        </li>
      ))}
    </ul>
  );
}
