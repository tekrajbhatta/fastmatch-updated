import { Icon } from '@/components/Icon';
import { ButtonLink } from '@/components/site/button';
import DateTile from '@/components/site/DateTile';
import { agesText, eventDateParts, ownName } from '@/lib/eventDisplay';
import type { CheckInState } from '@/lib/eventNight';
import { formatEventForViewer } from '@/lib/timezone';
import { venueLineWithCity } from '@/lib/venue';

/** One of the member's bookings still to come (GET /api/account/bookings). */
export interface BookedEvent {
  id: string; path: string; name: string; startsAt: string; ageMin: number; ageMax: number;
  theme: { name: string }; city: { name: string }; venue: { name: string; address: string | null };
  checkedIn: boolean; checkIn: CheckInState; checkInOpensAt: string; noMatches?: boolean;
}

/**
 * An event the member is booked into, as a plum ticket: what and when, and
 * their way in to check-in and choosing. Check-in is open from an hour before
 * the start until midnight. In the browser only (it reads the clock).
 */
export default function BookedTicket({ event: e }: { event: BookedEvent }) {
  const { weekday, day, month } = eventDateParts(e.startsAt, e.city.name);
  const { time, longDate } = formatEventForViewer(e.startsAt, e.city.name);
  const started = new Date(e.startsAt) <= new Date();
  const name = ownName(e);
  const open = e.checkIn === 'open' && !e.noMatches;
  return (
    <article className="flex flex-col gap-5 rounded-panel bg-plum bg-glow-plum p-[22px] text-on-plum-soft shadow-[0_18px_44px_rgba(62,10,99,0.24)] md:px-[34px] md:py-7 lg:flex-row lg:items-center lg:gap-[34px]">
      <div className="flex min-w-0 items-start gap-4 md:items-center md:gap-6 lg:flex-[1.1_1_0]">
        <DateTile weekday={weekday} day={day} month={month} large />
        <div className="flex min-w-0 flex-col gap-[5px] break-words">
          <p className="flex items-center gap-2 font-bold leading-[1.3] text-lime"><Icon name="check" size={16} strokeWidth={2.6} />You&apos;re booked in</p>
          <h3 className="text-[26px] font-extrabold leading-[1.12] tracking-[-0.025em] text-white md:text-[32px]">{agesText(e)}<span className="sr-only">, {longDate}</span></h3>
          <p className="leading-normal">
            {e.theme.name}{name && ` · ${name}`}<span className="max-md:hidden"> · </span><br className="md:hidden" />{venueLineWithCity(e.venue, e.city.name)}
          </p>
        </div>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-4 border-dashed border-white/[.28] max-lg:border-t-2 max-lg:pt-5 lg:flex-[1_1_0] lg:self-stretch lg:border-l-2 lg:pl-[34px]">
        <p className="flex min-w-0 flex-[1_1_220px] items-start gap-3 leading-normal">
          <Icon name="timer" size={22} className="mt-px text-lime" />
          <span className="min-w-0">
            <strong className="font-bold text-white">{started ? 'Started' : 'Starts'} <span className="whitespace-nowrap">{time}</span> ({e.city.name} time).</strong>{' '}
            {!e.noMatches && (e.checkIn === 'not-yet'
              ? <>Check-in opens at <span className="whitespace-nowrap">{formatEventForViewer(e.checkInOpensAt, e.city.name).time}</span>, an hour before the start.</>
              : open && (e.checkedIn ? <>You&apos;re checked in.</> : <>Check-in is open.</>))}
          </span>
        </p>
        <div className="flex flex-wrap gap-3 max-md:w-full max-md:[&>*]:flex-[1_1_auto]">
          {open && <ButtonLink href={`/events/${e.id}/checkin`} fullLoad size="card" onDark>{e.checkedIn ? 'Choose your matches' : 'Check in'}</ButtonLink>}
          <ButtonLink href={e.path} fullLoad size="card" variant="light" onDark>
            View event<span className="sr-only">: {agesText(e).toLowerCase()}, {weekday} {day} {month}, {e.venue.name}</span>
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
