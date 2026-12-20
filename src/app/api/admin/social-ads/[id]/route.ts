import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff, notAuthorized, notFound } from '@/lib/staff';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { adScope, AD_EVENT_SELECT } from '@/lib/socialAdAccess';
import { adEditSchema, adWhen, eventAdName, updatedDesign, type AdDesign } from '@/lib/socialAd';
import { adPicture } from '@/lib/socialAdPicture';

type Ctx = { params: Promise<{ id: string }> };

// GET /api/admin/social-ads/:id — a saved ad, for the Ad Maker. `update` is
// its design with its event's details as they are now, when they've changed
// since (a new date or venue): the Ad Maker offers it.
export const GET = withErrorHandling(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const ad = await prisma.socialAd.findFirst({ where: { id, ...adScope(staff) }, include: { event: { select: AD_EVENT_SELECT } } });
  if (!ad) return notFound('Ad not found');
  const design = ad.design as unknown as AdDesign;
  return NextResponse.json({
    id: ad.id, name: ad.name, updatedAt: ad.updatedAt, design, auto: design.auto, hasPicture: !!ad.picture,
    update: updatedDesign(design, ad.event),
    event: ad.event && { id: ad.event.id, text: `${eventAdName(ad.event)}, ${adWhen(ad.event.startsAt, ad.event.city.name)}` },
  });
});

// PATCH /api/admin/social-ads/:id — save it.
export const PATCH = withErrorHandling(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const parsed = adEditSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'This ad could not be saved.' }, { status: 400 });
  if (!(await prisma.socialAd.count({ where: { id, ...adScope(staff) } }))) return notFound('Ad not found');
  const { name, design, picture } = parsed.data;
  const small = await adPicture(picture);
  const ad = await prisma.socialAd.update({
    where: { id },
    data: { ...(name !== undefined ? { name: name || 'Untitled ad' } : {}), ...(design ? { design } : {}), ...(small ? { picture: small } : {}) },
    select: { id: true, name: true, updatedAt: true },
  });
  return NextResponse.json(ad);
});

// DELETE /api/admin/social-ads/:id
export const DELETE = withErrorHandling(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const gone = await prisma.socialAd.deleteMany({ where: { id, ...adScope(staff) } });
  return gone.count ? NextResponse.json({ ok: true }) : notFound('Ad not found');
});
