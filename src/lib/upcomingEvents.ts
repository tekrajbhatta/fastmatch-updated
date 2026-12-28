import type { Gender } from '@prisma/client';
import { prisma } from './prisma';
import { placesTaken } from './capacity';
import { publicUpcomingWhere } from './eventAvailability';
import { toPublicEvent } from './publicEvent';

/**
 * The upcoming events anyone may see, soonest first, for pages made on the
 * server: the homepage, and the first view of Upcoming Events. The same list
 * as GET /api/events gives the browser, by the same rules: which events
 * (eventAvailability.ts), what may be known about them (publicEvent.ts: never
 * how full one is, only whether it's sold out) and which the member has
 * booked. Read only.
 */
export async function upcomingEvents(member: { id: string; email: string; gender: Gender } | null) {
  const events = await prisma.event.findMany({
    where: publicUpcomingWhere(),
    include: { venue: true, theme: true, city: true },
    orderBy: { startsAt: 'asc' },
  });
  const bookings = member && events.length
    ? await prisma.booking.findMany({
        where: { memberId: member.id, eventId: { in: events.map((e) => e.id) }, status: 'CONFIRMED' },
        select: { eventId: true },
      })
    : [];
  const booked = new Set(bookings.map((b) => b.eventId));
  return Promise.all(
    events.map(async (e) => ({
      ...toPublicEvent(e, await placesTaken(e.id, { excludeMemberId: member?.id, excludeEmail: member?.email }), member?.gender),
      bookedByMe: booked.has(e.id),
    })),
  );
}
