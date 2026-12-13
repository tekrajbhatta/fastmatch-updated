import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff, canSeeCity, eventPlaceProblem, notAuthorized, notFound } from '@/lib/staff';
import { sendEmail } from '@/lib/emails/send';
import { sendSms } from '@/lib/sms/send';
import { eventChangeEmail, eventChangeSms } from '@/lib/emails/eventEmails';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { venueLine } from '@/lib/venue';
import { eventTimeFor } from '@/lib/timezone';
import { eventLabel } from '@/lib/eventLabel';
import { checkEventEdit, CHECK_FIELDS, CLOSED_EVENT_DATE_MESSAGE, movesClosedEvent, NO_MATCHES_SWITCH_MESSAGE, switchesNoMatchesTooLate } from '@/lib/eventInput';
import { adminEvent } from '@/lib/adminEvents';
import { autoSeoUpdates } from '@/lib/seo';
import { eventContactEmail } from '@/lib/eventContact';

// GET /api/admin/events/:id — one event for the admin's screens (its page,
// Edit event, the add screens, the check-in QR), as the list gives it. They
// used to load every event to show one.
export const GET = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const params = await ctx.params;
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const event = await adminEvent(params.id);
  // Outside a franchisee's locations: as if it didn't exist.
  if (!event || !canSeeCity(staff, event.cityId)) return notFound('Event not found');
  return NextResponse.json(event);
});

// PATCH /api/admin/events/:id — edit any field. Attendees are notified by
// email and SMS ONLY when the date/time or the venue changes. Unticking
// "Visible to the public" only hides the event (Gil, Q3: "I may have reasons
// to hide an event but still keep bookings"); it used to be how an event was
// cancelled, and told everyone. Cancelling is its own action now
// (/api/admin/events/:id/cancel), which also refunds.
export const PATCH = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const params = await ctx.params;
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();

  const before = await prisma.event.findUniqueOrThrow({
    where: { id: params.id },
    include: { venue: true, theme: true, city: true },
  });
  if (!canSeeCity(staff, before.cityId)) return notFound('Event not found');
  // The same rules as "New event", each problem against its field
  // (src/lib/eventInput.ts). Only the event's own details can be changed
  // here; this used to pass whatever it was sent straight to the database.
  const checked = checkEventEdit(await req.json().catch(() => ({})), before);
  if (!checked.ok) return NextResponse.json({ error: CHECK_FIELDS, fieldErrors: checked.fieldErrors }, { status: 400 });
  // A franchisee keeps it in their locations, at a venue there.
  const outside = await eventPlaceProblem(staff, checked.data.cityId ?? before.cityId, checked.data.venueId ?? before.venueId);
  if (outside) return NextResponse.json({ error: CHECK_FIELDS, fieldErrors: outside }, { status: 400 });
  if (movesClosedEvent(before, checked.data.startsAt)) {
    return NextResponse.json({ error: CLOSED_EVENT_DATE_MESSAGE, fieldErrors: { startsAt: CLOSED_EVENT_DATE_MESSAGE } }, { status: 400 });
  }
  if (switchesNoMatchesTooLate(before, checked.data.ratingAudience)) {
    return NextResponse.json({ error: NO_MATCHES_SWITCH_MESSAGE, fieldErrors: { ratingAudience: NO_MATCHES_SWITCH_MESSAGE } }, { status: 400 });
  }
  let event = await prisma.event.update({
    where: { id: params.id },
    data: checked.data,
    include: { venue: true, theme: true, city: true },
  });
  // SEO wording made from the event's details follows them: a new date or
  // venue must not leave the old one showing in Google (src/lib/seo.ts).
  const seo = autoSeoUpdates(before, event);
  if (Object.keys(seo).length) event = await prisma.event.update({ where: { id: event.id }, data: seo, include: { venue: true, theme: true, city: true } });

  let notified = 0;
  const notifyFailures: { member: string; channel: 'email' | 'sms' }[] = [];

  // ONLY these two things notify attendees. Everything else on this form —
  // expenses, cost, capacity, age range, name, theme, visibility — is admin
  // bookkeeping that no attendee needs a text about.
  //
  // This used to compare startsAt alone, but the edit form round-tripped the
  // timestamp through a timezone bug (see src/lib/datetime.ts), so the value
  // differed on EVERY save and adding $100 of expenses texted the whole
  // event. Both halves are fixed: the form no longer corrupts the timestamp,
  // and the comparison below is explicit about what counts as a change.
  const timeChanged = before.startsAt.getTime() !== new Date(event.startsAt).getTime();
  const venueChanged = before.venueId !== event.venueId;
  // An event that has already started is being corrected for the records
  // (the venue for the reports, say), not moved: nobody is told about it.
  const alreadyStarted = before.startsAt.getTime() <= Date.now();

  // Moved to a later day: the reminder (sent a day or two before the old
  // date) goes again before the new one. It used to stay "sent", so nobody
  // was reminded of the new date. A move of a few hours keeps the reminder
  // already sent: the change notice covers it.
  if (!alreadyStarted && new Date(event.startsAt).getTime() - before.startsAt.getTime() >= 24 * 60 * 60 * 1000) {
    await prisma.booking.updateMany({ where: { eventId: event.id, reminderSent: true }, data: { reminderSent: false } });
  }

  if ((timeChanged || venueChanged) && !alreadyStarted) {
    const change = {
      eventName: eventLabel(event),
      themeName: event.theme.name,
      ageMin: event.ageMin,
      ageMax: event.ageMax,
      oldVenue: before.venue.name,
      newVenue: event.venue.name,
      newVenueFull: venueLine(event.venue),
      oldStartsAt: before.startsAt,
      newStartsAt: new Date(event.startsAt),
      venueChanged,
      timeChanged,
      cancelled: false,
      // The franchisee's address in their location, Gil's otherwise.
      contactEmail: await eventContactEmail(event),
    };

    const bookings = await prisma.booking.findMany({
      where: { eventId: event.id, status: 'CONFIRMED' },
      include: { member: { include: { city: true } } },
    });

    // The event is already saved by this point, so a single bad number or a
    // provider hiccup must not throw — that would 500 the admin AND silently
    // strand every attendee after the failure, with no way to tell who was
    // notified. Each send is isolated and failures are reported back so the
    // admin can follow up.
    for (const booking of bookings) {
      // Times are the event's local time; an attendee registered somewhere
      // the clock reads differently is told whose time it is.
      const theirs = { ...change, ...eventTimeFor(new Date(event.startsAt), event.city.name, booking.member.city?.name) };
      const { subject, html } = eventChangeEmail({ ...theirs, memberName: booking.member.name });
      try {
        await sendEmail({ to: booking.member.email, subject, html });
      } catch (err) {
        // The member's id, not their address: this log is kept for weeks.
        console.error(`Event ${event.id}: change email to member ${booking.member.id} failed`, err);
        notifyFailures.push({ member: booking.member.name, channel: 'email' });
      }
      // No mobile yet (imported from the old site, booked in by the admin): email only.
      if (!booking.member.mobile.trim()) continue;
      try {
        await sendSms({ to: booking.member.mobile, body: eventChangeSms(theirs) });
      } catch (err) {
        console.error(`Event ${event.id}: change SMS to member ${booking.member.id} failed`, err);
        notifyFailures.push({ member: booking.member.name, channel: 'sms' });
      }
    }

    notified = bookings.length;
  }

  // What the attendees were told about, so the screen can word any failures.
  return NextResponse.json({ ...event, notified, notifyFailures, notifiedAbout: { time: timeChanged, venue: venueChanged } });
});

// DELETE /api/admin/events/:id — the event page's "Delete event", offered
// only for an event with no bookings at all (any status). One with bookings
// is refused rather than quietly cancelled: cancelling is its own decision.
// (Its ratings and matches need bookings, so there are none either; feedback,
// blasts and discount codes that mention it cope with it being gone.)
export const DELETE = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const params = await ctx.params;
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();

  const event = await prisma.event.findUniqueOrThrow({
    where: { id: params.id },
    include: { _count: { select: { bookings: true } } },
  });
  if (!canSeeCity(staff, event.cityId)) return notFound('Event not found');

  if (event._count.bookings > 0) {
    return NextResponse.json({ error: 'This event has bookings, so it can\'t be deleted.' }, { status: 409 });
  }
  await prisma.event.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true, action: 'deleted' });
});
