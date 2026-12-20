import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStaff, notAuthorized, notFound } from '@/lib/staff';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { adScope } from '@/lib/socialAdAccess';

// GET /api/admin/social-ads/:id/picture — its small picture, for the Social Ads page.
export const GET = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const staff = await requireStaff(req);
  if (!staff) return notAuthorized();
  const ad = await prisma.socialAd.findFirst({ where: { id, ...adScope(staff) }, select: { picture: true } });
  if (!ad?.picture) return notFound('No picture');
  return new NextResponse(new Uint8Array(ad.picture), { headers: { 'Content-Type': 'image/jpeg' } });
});
