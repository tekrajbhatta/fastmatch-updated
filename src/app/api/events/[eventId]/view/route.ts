import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionMember } from '@/lib/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { isPrefetch, recordEventView } from '@/lib/eventViews';

// POST /api/events/:eventId/view — the event page, once it's open in the
// browser and the visitor is logged in, counts the view (src/lib/eventViews.ts).
// Answers { recorded } either way: the page doesn't wait on it or show it.
export const POST = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ eventId: string }> }) => {
  const { eventId } = await ctx.params;
  const none = () => NextResponse.json({ recorded: false });
  // A prefetch is never a view (the page itself never sends one, but
  // anything that says it is one is ignored all the same).
  if (isPrefetch(req.headers)) return none();
  const member = await getSessionMember(req);
  // Logged-in members only; not Gil or a franchisee.
  if (!member || member.isAdmin || member.isFranchisee) return none();
  if (typeof eventId !== 'string' || eventId.length > 100) return none();
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return none();
  await recordEventView(member.id, event.id);
  return NextResponse.json({ recorded: true });
});
