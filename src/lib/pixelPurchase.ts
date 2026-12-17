import { prisma } from './prisma';

/** A booking is reported only in its first day: older ones (made before the pixel, say) never are. */
const REPORT_WITHIN_MS = 24 * 60 * 60 * 1000;

/**
 * The booking the booked page reports to the Meta Pixel (src/lib/metaPixel.ts):
 * a Purchase, or CompleteRegistration when nothing was paid. Claimed once per booking: the first time this is asked, it's marked sent
 * (Booking.pixelPurchaseAt), so a refresh, another visit or another device
 * never sends it again. Null when there's nothing to send.
 *
 * Only a booking the member made and paid for online (or got free with a
 * code), in its first day. Not one Gil recorded (cash, card at the desk, pay
 * at door, friend booked in), and not a friend's: the member who brought them
 * is the one who paid.
 *
 * `value` is what was kept of the payment: the member's own place and their
 * friends' who were booked in. A friend who couldn't be added was refunded,
 * so isn't counted. 0 for a free booking (a 100% discount code).
 */
export async function claimPixelPurchase(eventId: string, memberId: string, now = new Date()): Promise<{ bookingId: string; value: number } | null> {
  const b = await prisma.booking.findUnique({
    where: { eventId_memberId: { eventId, memberId } },
    select: { id: true, status: true, paymentMethod: true, bookedById: true, confirmedAt: true, pixelPurchaseAt: true, paidAmount: true },
  });
  if (!b || b.status !== 'CONFIRMED' || b.paymentMethod !== null || b.bookedById || b.pixelPurchaseAt) return null;
  if (!b.confirmedAt || now.getTime() - b.confirmedAt.getTime() > REPORT_WITHIN_MS) return null;
  const claimed = await prisma.booking.updateMany({ where: { id: b.id, status: 'CONFIRMED', pixelPurchaseAt: null }, data: { pixelPurchaseAt: now } });
  if (claimed.count !== 1) return null;
  const friends = await prisma.booking.aggregate({ where: { bookedById: b.id, status: 'CONFIRMED' }, _sum: { paidAmount: true } });
  const cents = Math.round(Number(b.paidAmount) * 100) + Math.round(Number(friends._sum.paidAmount ?? 0) * 100);
  return { bookingId: b.id, value: cents / 100 };
}
