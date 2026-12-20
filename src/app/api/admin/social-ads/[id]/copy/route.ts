import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff, notAuthorized, notFound } from '@/lib/staff';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { adScope, adEvent, AD_EVENT_SELECT } from '@/lib/socialAdAccess';
import { adCopySchema, designForEvent, eventAdName, type AdDesign } from '@/lib/socialAd';

// POST /api/admin/social-ads/:id/copy { eventId } — "Duplicate" and "Use for
// this event": a new ad with the same design and that event's details. The
// ad copied from is never changed. No picture yet: the Ad Maker, which opens
// the copy next, makes it.
export const POST = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const parsed = adCopySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Please choose an event.' }, { status: 400 });
  const { eventId } = parsed.data;
  const from = await prisma.socialAd.findFirst({ where: { id, ...adScope(staff) }, include: { event: { select: AD_EVENT_SELECT } } });
  if (!from) return notFound('Ad not found');
  const event = eventId ? await adEvent(staff, eventId) : null;
  if (eventId && !event) return notFound('Event not found');

  const design = from.design as unknown as AdDesign;
  // Named after its event: the copy is named after its own. A name Gil gave it stays.
  const name = event && event.id !== from.eventId
    ? (from.event && from.name === eventAdName(from.event) ? eventAdName(event) : from.name)
    : `${from.name.slice(0, 113)} (copy)`;
  const copy = await prisma.socialAd.create({
    data: {
      name, eventId, createdById: staff.member.id,
      // The same event, or none before and none now: an exact copy.
      design: eventId === from.eventId ? design : designForEvent(design, event),
    },
    select: { id: true },
  });
  return NextResponse.json(copy, { status: 201 });
});
