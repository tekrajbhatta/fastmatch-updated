import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff, notAuthorized, notFound } from '@/lib/staff';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { adScope, adEvent, AD_EVENT_SELECT } from '@/lib/socialAdAccess';
import { adWhen, newAdSchema } from '@/lib/socialAd';
import { adPicture } from '@/lib/socialAdPicture';

// GET /api/admin/social-ads — the saved ads, last changed first (a
// franchisee: only theirs), without their designs.
export const GET = withErrorHandling(async (req: NextRequest) => {
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const ads = await prisma.socialAd.findMany({
    where: adScope(staff),
    orderBy: { updatedAt: 'desc' },
    select: { id: true, name: true, updatedAt: true, createdById: true, createdBy: { select: { name: true } }, event: { select: AD_EVENT_SELECT } },
  });
  return NextResponse.json(ads.map((a) => ({
    id: a.id, name: a.name, updatedAt: a.updatedAt,
    // Whose it is, when it isn't the viewer's own.
    by: a.createdById === staff.member.id ? null : a.createdBy?.name ?? null,
    event: a.event && { id: a.event.id, number: a.event.number, text: `${adWhen(a.event.startsAt, a.event.city.name)} · ${a.event.venue.name}, ${a.event.city.name}` },
  })));
});

// POST /api/admin/social-ads — save a new ad.
export const POST = withErrorHandling(async (req: NextRequest) => {
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const parsed = newAdSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'This ad could not be saved.' }, { status: 400 });
  const { name, eventId, design, picture } = parsed.data;
  if (eventId && !(await adEvent(staff, eventId))) return notFound('Event not found');
  const ad = await prisma.socialAd.create({
    data: { name: name || 'Untitled ad', eventId, design, createdById: staff.member.id, picture: await adPicture(picture) },
    select: { id: true, name: true, updatedAt: true },
  });
  return NextResponse.json(ad, { status: 201 });
});
