import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';

// GET /api/admin/members/clicked-blasts — the Members list's "Clicked a link
// in" choices: every blast whose emails have tracked links (sent since click
// tracking began, src/lib/blastLinks.ts), the most recently sent first, with
// how many members have clicked one of its links. Gil's only.
export const GET = withErrorHandling(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

  const [blasts, counts] = await Promise.all([
    prisma.campaign.findMany({
      where: { links: { some: {} } },
      select: { id: true, title: true, sends: { orderBy: { startedAt: 'desc' }, take: 1, select: { startedAt: true } } },
    }),
    prisma.$queryRaw<{ campaignId: string; clickers: bigint }[]>`
      SELECT l.\`campaignId\` AS campaignId, COUNT(DISTINCT c.\`memberId\`) AS clickers
      FROM \`BlastClick\` c JOIN \`BlastLink\` l ON l.\`id\` = c.\`linkId\`
      GROUP BY l.\`campaignId\``,
  ]);
  const clickers = new Map(counts.map((c) => [c.campaignId, Number(c.clickers)]));
  const list = blasts
    .map((b) => ({ id: b.id, title: b.title, lastSentAt: b.sends[0]?.startedAt ?? null, clickers: clickers.get(b.id) ?? 0 }))
    .sort((a, b) => (b.lastSentAt?.getTime() ?? 0) - (a.lastSentAt?.getTime() ?? 0));
  return NextResponse.json(list);
});
