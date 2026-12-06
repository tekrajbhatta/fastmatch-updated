import { Prisma } from '@prisma/client';
import { birthDateRange } from './age';
import { joinedDays } from './memberFilterParams';
import { startOfDayIn, addDays } from './zonedTime';
import { EVENT_TIME_ZONE } from './datetime';

// Shared shape used by both GET /api/admin/members (search/filter screen)
// and Campaign.filter (who a newsletter/SMS blast goes to). One filter
// implementation, not two — per the decision to build marketing natively
// instead of duplicating member data in a third-party tool.
export interface MemberFilter {
  search?: string; // matches name, email, or mobile
  // Members whose mobile matches the search digit for digit, however it was
  // typed: filled in by withMobileMatches (src/lib/memberSearch.ts), never
  // saved with a blast's filter.
  mobileMatchIds?: string[];
  gender?: 'MALE' | 'FEMALE';
  cityId?: string;
  // A franchisee's Members search: only members in their locations
  // (src/lib/staff.ts). Set by the server, never saved with a blast.
  cityIds?: string[];
  ageMin?: number;
  ageMax?: number;
  marketingOptInOnly?: boolean; // Campaign sends should always set this true
  // Matches the real Blast screen: "Email and SMS" and "SMS" are treated as
  // different groups — pass both values to reach everyone who can receive SMS.
  contactMethods?: ('EMAIL_AND_SMS' | 'EMAIL' | 'SMS')[];
  excludeBounced?: boolean; // default true for campaign sends — see buildMemberWhere
  // Blasts' "Exclude booked members": leave out anyone with a paid booking
  // for this event — or, with eventId null, for any upcoming event.
  excludeBookedIn?: { eventId: string | null };
  // Accounts still waiting for their first password (friends booked in by
  // someone else, Tell A Friend invitees) never chose to join: blasts always
  // leave them out. The Members screen still lists them.
  excludeAwaitingPasswordSetup?: boolean;
  // Blasts: only members the blast can actually reach — who accept at least
  // one of the channels being sent (unless respectContactMethod is false, for
  // "Ignore preference"), where email only counts for a confirmed address
  // that hasn't bounced, and a text for a confirmed mobile. A bounced member
  // can still get the text part of a blast.
  reachableBy?: { email: boolean; sms: boolean; respectContactMethod: boolean };
  // Blasts: also email addresses the email check couldn't confirm (held back,
  // Member.emailHeldBack). Off unless the Send tab's box is ticked for a send.
  includeHeldBack?: boolean;
  // Members who have clicked a link in a blast's emails (src/lib/blastLinks.ts):
  // a blast's id, or "any" (or true, as saved before Dec 2026) for any blast.
  // Gil's Members filter, and a blast made from it.
  clickedBlast?: boolean | string;
  // Joined (Member.createdAt) on or after / up to these Sydney days,
  // "YYYY-MM-DD" (memberFilterParams.ts). Gil's Members filter and blasts.
  joinedFrom?: string;
  joinedTo?: string;
  // The Send tab's "Leave out members this blast has already been sent to",
  // saved with the blast's filter. recipientFilter turns it into
  // notSentBlastId, with the blast's own id.
  leaveOutSent?: boolean;
  // Members this blast hasn't reached yet (BlastRecipient): set by recipientFilter.
  notSentBlastId?: string;
}

export function buildMemberWhere(filter: MemberFilter): Prisma.MemberWhereInput {
  // Never a franchisee's login: staff, not a member (src/lib/franchise.ts).
  // Not on the Members screen, in an export or in any blast.
  const where: Prisma.MemberWhereInput = { isFranchisee: false };

  if (filter.search) {
    where.OR = [
      { name: { contains: filter.search } },
      { email: { contains: filter.search } },
      { mobile: { contains: filter.search } },
      ...(filter.mobileMatchIds?.length ? [{ id: { in: filter.mobileMatchIds } }] : []),
    ];
  }
  if (filter.gender) where.gender = filter.gender;
  if (filter.cityId) where.cityId = filter.cityId;
  if (filter.cityIds) {
    // A city outside theirs finds nobody.
    where.cityId = filter.cityId ? (filter.cityIds.includes(filter.cityId) ? filter.cityId : { in: [] }) : { in: filter.cityIds };
  }
  if (filter.marketingOptInOnly) where.marketingOptIn = true;
  if (filter.contactMethods?.length) where.contactMethod = { in: filter.contactMethods };
  if (filter.excludeBounced) where.emailBounced = false;
  if (filter.clickedBlast === true || filter.clickedBlast === 'any') where.blastClicks = { some: {} };
  else if (typeof filter.clickedBlast === 'string' && filter.clickedBlast) where.blastClicks = { some: { link: { campaignId: filter.clickedBlast } } };
  if (filter.excludeAwaitingPasswordSetup) where.awaitingPasswordSetup = false;
  if (filter.reachableBy) {
    const { email, sms, respectContactMethod } = filter.reachableBy;
    // Each way needs a confirmed address: a mistyped mobile or email belongs
    // to a stranger. (Never an empty {} here: Prisma drops one that sits
    // beside another condition in an OR.)
    const ways: Prisma.MemberWhereInput[] = [];
    if (email) {
      ways.push({
        emailVerified: true, emailBounced: false,
        // Held back after the email check, unless this send includes them.
        ...(filter.includeHeldBack ? {} : { emailHeldBack: false }),
        ...(respectContactMethod ? { contactMethod: { in: ['EMAIL_AND_SMS', 'EMAIL'] } } : {}),
      });
    }
    if (sms) ways.push({ mobileVerified: true, ...(respectContactMethod ? { contactMethod: { in: ['EMAIL_AND_SMS', 'SMS'] } } : {}) });
    // Its own AND, so it can't clash with the search's OR. No channel: nobody.
    where.AND = [{ OR: ways.length ? ways : [{ id: { in: [] } }] }];
  }
  if (filter.excludeBookedIn) {
    // Paid bookings only — an unpaid one isn't a booking (see pendingBooking.ts).
    const eventId = filter.excludeBookedIn.eventId;
    where.bookings = {
      none: { status: 'CONFIRMED', ...(eventId ? { eventId } : { event: { startsAt: { gte: new Date() } } }) },
    };
  }

  if (filter.notSentBlastId) where.blastsReceived = { none: { campaignId: filter.notSentBlastId } };

  const [joinedFrom, joinedTo] = joinedDays(filter.joinedFrom, filter.joinedTo);
  if (joinedFrom || joinedTo) {
    // Whole days on Sydney's clock: from 12:00 am on the first to the end of the last.
    where.createdAt = {
      ...(joinedFrom ? { gte: startOfDayIn(joinedFrom, EVENT_TIME_ZONE) } : {}),
      ...(joinedTo ? { lt: startOfDayIn(addDays(joinedTo, 1), EVENT_TIME_ZONE) } : {}),
    };
  }

  if (filter.ageMin != null || filter.ageMax != null) {
    // Same definition of age as everywhere else (src/lib/age.ts). The upper
    // bound used to include people on their (max + 1)th birthday.
    where.dateOfBirth = birthDateRange(filter.ageMin, filter.ageMax);
  }

  return where;
}
