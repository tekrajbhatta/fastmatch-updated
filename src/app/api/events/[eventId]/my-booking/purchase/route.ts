import { NextRequest, NextResponse } from 'next/server';
import { getSessionMember } from '@/lib/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { claimPixelPurchase } from '@/lib/pixelPurchase';

// POST /api/events/:eventId/my-booking/purchase — the booked page, for the
// Meta Pixel: the signed-in member's booking for this event to report, once
// only ({ purchase: { bookingId, value } }: a Purchase, or CompleteRegistration
// when the value is 0), or { purchase: null } (src/lib/pixelPurchase.ts).
export const POST = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ eventId: string }> }) => {
  const { eventId } = await ctx.params;
  const member = await getSessionMember(req);
  if (!member) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  return NextResponse.json({ purchase: await claimPixelPurchase(eventId, member.id) });
});
