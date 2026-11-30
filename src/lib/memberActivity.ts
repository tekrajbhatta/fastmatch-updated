/**
 * Member activity for the admin (Gil, Dec 2026): when each member last logged
 * in, and last changed their own details.
 *
 * Member.lastLoginAt: set whenever the site signs a member in: the login
 * form, finishing sign-up, and the Welcome form for someone a friend booked
 * in (both log them in). Not a password change: they're already in. A member
 * who stays logged in (sessions last 30 days) keeps the day they logged in.
 *
 * Member.profileUpdatedAt: set only when the member changes their OWN
 * details, and only when something actually changed: Edit profile (name,
 * mobile, city, date of birth), confirming a new email address, the Welcome
 * form, and turning event news and offers on or off (My account, or the
 * Unsubscribe links in our emails and texts). Never by Gil's edits, bounces,
 * imports, the email check, bookings or a password change: that's why it
 * isn't Prisma's @updatedAt, which all of those would move.
 *
 * No Prisma import: pure, so it's tested directly.
 */

export interface OwnDetails {
  name: string;
  mobile: string;
  cityId: string | null;
  dateOfBirth: Date;
  marketingOptIn: boolean;
}

/** Does saving `next` over `before` change any of the member's details? Fields left out of `next` aren't being saved. */
export function ownDetailsChanged(before: OwnDetails, next: Partial<OwnDetails>): boolean {
  if (next.name !== undefined && next.name.trim() !== before.name.trim()) return true;
  if (next.mobile !== undefined && next.mobile.trim() !== before.mobile.trim()) return true;
  if (next.cityId !== undefined && (next.cityId || null) !== (before.cityId || null)) return true;
  if (next.dateOfBirth !== undefined && next.dateOfBirth.getTime() !== before.dateOfBirth.getTime()) return true;
  if (next.marketingOptIn !== undefined && next.marketingOptIn !== before.marketingOptIn) return true;
  return false;
}
