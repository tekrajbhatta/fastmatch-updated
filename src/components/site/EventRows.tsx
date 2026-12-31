import { Icon } from '@/components/Icon';
import { ButtonLink } from '@/components/site/button';
import DateTile from '@/components/site/DateTile';
import type { EventListItem } from '@/components/site/EventGrid';
import ZoneNote from '@/components/site/ZoneNote';
import { agesText, eventDateParts, ownName, suburbOf } from '@/lib/eventDisplay';
import { eventPrice } from '@/lib/price';

/**
 * Events in a list, one under another in one card: Other events on a member's
 * Upcoming Events, and Events suitable for you on My Match History. The title
 * opens the event, the button its price panel (#book). A row the member is
 * booked into is pale lime and says "Booked in".
 */
export default function EventRows({ events, main = false, showCity, profileMatch = false }: {
  events: EventListItem[];
  /** The main button on each: these are the ones for them. */
  main?: boolean;
  /** Events from every city: say which. */
  showCity: boolean;
  /** The "Profile match" tick: their age is in the event's range. */
  profileMatch?: boolean;
}) {
  return (
    <ul className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      {events.map((e) => {
        const { weekday, day, month, time } = eventDateParts(e.startsAt, e.city.name);
        const startsAt = new Date(e.startsAt).toISOString();
        const ages = agesText(e);
        const which = `${ages.toLowerCase()}, ${weekday} ${day} ${month}, ${e.venue.name}`;
        const type = [e.theme.name.trim(), ownName(e)].filter(Boolean).join(' · ');
        const suburb = suburbOf(e.venue.address, e.city.name);
        const place = showCity && suburb !== e.city.name.trim() ? `${suburb}, ${e.city.name}` : suburb;
        const clock = <>{time}<ZoneNote startsAt={startsAt} city={e.city.name} /></>;
        return (
          <li key={e.id} className={`flex flex-wrap items-center gap-4 border-b border-line p-5 text-ink-soft last:border-b-0 md:flex-nowrap md:gap-x-7 md:px-[26px] md:py-[18px] ${e.bookedByMe ? 'bg-lime-pale' : ''}`}>
            <div className="flex min-w-0 flex-[1_1_100%] items-start gap-[18px] md:flex-1 md:items-center lg:flex-[1.7_1_0]">
              <DateTile weekday={weekday} day={day} month={month} tone={e.bookedByMe ? 'lime' : 'lilac'} />
              <div className="flex min-w-0 flex-col gap-0.5 break-words">
                <h3 className="text-card text-ink">
                  <a href={e.path} aria-label={`View event: ${which}`} className="tap-room rounded-sm underline-offset-4 hover:underline focus-ring">{ages}</a>
                </h3>
                <p className="leading-[1.4]">{type}<span className="max-lg:hidden"> · {clock}</span></p>
                <p className="flex items-start gap-2 leading-[1.45] lg:hidden">
                  <Icon name="pin" size={18} strokeWidth={1.9} className="mt-0.5 text-violet" />
                  <span className="min-w-0">{e.venue.name}, {place} · {clock}</span>
                </p>
                {profileMatch && (
                  <p className="mt-0.5 flex items-center gap-[7px] font-semibold leading-[1.35] text-violet"><Icon name="check" size={16} strokeWidth={2.4} />Profile match</p>
                )}
              </div>
            </div>
            <p className="hidden min-w-0 flex-[1_1_0] items-start gap-2 break-words leading-[1.45] lg:flex">
              <Icon name="pin" size={18} strokeWidth={1.9} className="mt-0.5 text-violet" />
              <span className="min-w-0">{e.venue.name}<br />{place}</span>
            </p>
            <div className="flex w-full items-center justify-between gap-4 md:w-auto md:flex-none md:gap-6">
              <p className="flex min-w-0 flex-col gap-px md:w-[92px]">
                <span className="text-card text-ink">{eventPrice(Number(e.cost))}</span>
                {e.offering && <span className="text-sm font-semibold leading-[1.3]">{e.offering}</span>}
              </p>
              <div className="flex flex-none justify-end md:w-[142px]">
                {e.bookedByMe ? (
                  <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-full bg-lime px-[18px] py-3 font-extrabold leading-none text-plum"><Icon name="check" size={16} strokeWidth={2.6} />Booked in</span>
                ) : e.soldOut || e.fullForYou ? (
                  <span className="whitespace-nowrap rounded-full bg-ink/[.08] px-[18px] py-3 font-bold leading-none">Sold out</span>
                ) : (
                  <ButtonLink href={`${e.path}#book`} fullLoad size="card" variant={main ? 'primary' : 'secondary'}>Book a seat<span className="sr-only">: {which}</span></ButtonLink>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
