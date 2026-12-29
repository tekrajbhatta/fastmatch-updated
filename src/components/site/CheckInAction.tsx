import { ButtonLink } from '@/components/site/button';
import { formatEventForViewer } from '@/lib/timezone';
import type { CheckInState } from '@/lib/eventNight';

/**
 * On a booked event's page, the way in to the night: "Check in" while it's open
 * (from an hour before the start until midnight), "Choose your matches" once
 * checked in, and before that, when check-in opens. Members used to have no
 * way in from the site: only the link in their booking email, or the QR code
 * at the venue.
 */
export default function CheckInAction({ eventId, cityName, state, opensAt, checkedIn, noMatches = false }: {
  eventId: string;
  cityName: string;
  state: CheckInState;
  opensAt: string | Date;
  checkedIn: boolean;
  /** An event with no check-in or matches: nothing to show. */
  noMatches?: boolean;
}) {
  if (state === 'closed' || noMatches) return null;
  if (state === 'not-yet') {
    const opens = formatEventForViewer(opensAt, cityName);
    return (
      <p className="leading-normal text-ink-soft">
        Check-in opens at <span className="whitespace-nowrap">{opens.time}</span> on <span className="whitespace-nowrap">{opens.shortDate}</span>{opens.note ? ` (${opens.note})` : ''}, an hour before the start.
      </p>
    );
  }
  return (
    <ButtonLink href={`/events/${eventId}/checkin`} fullLoad block>
      {checkedIn ? 'Choose your matches' : 'Check in'}
    </ButtonLink>
  );
}
