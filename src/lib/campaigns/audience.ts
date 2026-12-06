import type { MemberFilter } from '../memberFilter';

/**
 * Who a blast actually goes to, out of the members a filter matches.
 *
 * A blast only reaches members who opted in to event news and offers
 * (marketingOptIn), whatever the settings: an unsubscribe is always honoured
 * (the user, 7 Oct; the Spam Act requires it).
 *
 * Unless "Ignore preference" is ticked, they must also accept at least one of
 * the channels being sent (Email and SMS / Email / SMS — "Do not contact"
 * never matches). "Ignore preference" overrides only that choice.
 * Whatever the settings, email only counts for an address the member has
 * confirmed and that hasn't bounced, and a text for a mobile they've
 * confirmed (a mistyped one belongs to a stranger). A bounced member can
 * still get the text part of a blast (they used to be dropped from the
 * whole send).
 *
 * With "Exclude booked members", anyone already booked (into the chosen event,
 * or any upcoming one) is left out too.
 *
 * Whatever the settings, accounts still waiting for their first password are
 * left out: they never signed up, and a Tell A Friend invitee was promised no
 * further contact unless they finished registering. "Ignore preference"
 * overrides people's choices, not the fact that they never made one.
 *
 * With "Leave out members this blast has already been sent to" (saved in the
 * filter as leaveOutSent), anyone an earlier send of this blast reached is
 * left out too (BlastRecipient). It needs the blast's id: without one (the
 * Members list's "blast these filtered members" page) it does nothing.
 *
 * One function, used by the send itself AND every count shown before it, so
 * "N members will receive this" is always the number that actually go.
 */
export function recipientFilter(
  base: MemberFilter,
  blast: { id?: string; sendEmail: boolean; sendSms: boolean; ignorePreference: boolean; excludeBooked?: boolean; excludeBookedEventId?: string | null },
): MemberFilter {
  const { leaveOutSent, notSentBlastId: _ignored, ...rest } = base;
  return {
    ...rest,
    marketingOptInOnly: true,
    reachableBy: { email: blast.sendEmail, sms: blast.sendSms, respectContactMethod: !blast.ignorePreference },
    excludeAwaitingPasswordSetup: true,
    // Applies whatever "Ignore preference" says: it's about who's coming, not consent.
    ...(blast.excludeBooked ? { excludeBookedIn: { eventId: blast.excludeBookedEventId ?? null } } : {}),
    ...(leaveOutSent && blast.id ? { notSentBlastId: blast.id } : {}),
  };
}
