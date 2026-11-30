import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { eventIdInLink, linkLabel } from '@/lib/campaigns/clickLabels';
import { timeZoneForCity } from '@/lib/timezone';

/** The "who clicked" list shows this many at most (the latest), and says how many more. */
const PEOPLE_SHOWN = 500;

// GET /api/admin/campaigns/:id/clicks — the blast's Clicks tab: how many
// members clicked its links and how often, each link, and who clicked
// (src/lib/blastLinks.ts). Gil's only.
export const GET = withErrorHandling(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

  const [links, totals, people, peopleTotal] = await Promise.all([
    prisma.blastLink.findMany({ where: { campaignId: id }, select: { id: true, url: true } }),
    prisma.$queryRaw<{ members: bigint; clicks: bigint | null }[]>`
      SELECT COUNT(DISTINCT c.\`memberId\`) AS members, SUM(c.\`clickCount\`) AS clicks
      FROM \`BlastClick\` c JOIN \`BlastLink\` l ON l.\`id\` = c.\`linkId\`
      WHERE l.\`campaignId\` = ${id}`,
    prisma.blastClick.findMany({
      where: { link: { campaignId: id } },
      orderBy: { lastClickedAt: 'desc' },
      take: PEOPLE_SHOWN,
      select: {
        linkId: true, clickCount: true, firstClickedAt: true, lastClickedAt: true,
        member: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.blastClick.count({ where: { link: { campaignId: id } } }),
  ]);
  const perLink = links.length
    ? await prisma.blastClick.groupBy({ by: ['linkId'], where: { linkId: { in: links.map((l) => l.id) } }, _count: { _all: true }, _sum: { clickCount: true } })
    : [];

  // Links to an event's page are named by the event.
  const eventIds = [...new Set(links.map((l) => eventIdInLink(l.url)).filter((e): e is string => !!e))];
  const events = eventIds.length
    ? await prisma.event.findMany({ where: { id: { in: eventIds } }, select: { id: true, name: true, startsAt: true, city: { select: { name: true } } } })
    : [];
  const eventById = new Map(events.map((e) => [e.id, {
    name: e.name,
    date: e.startsAt.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: timeZoneForCity(e.city?.name) }),
  }]));
  const label = new Map(links.map((l) => {
    const eventId = eventIdInLink(l.url);
    return [l.id, { url: l.url, label: linkLabel(l.url, eventId ? eventById.get(eventId) : null) }];
  }));
  const counts = new Map(perLink.map((p) => [p.linkId, { members: p._count._all, clicks: p._sum.clickCount ?? 0 }]));

  return NextResponse.json({
    members: Number(totals[0]?.members ?? 0),
    clicks: Number(totals[0]?.clicks ?? 0),
    links: links
      .map((l) => ({ id: l.id, ...label.get(l.id)!, ...(counts.get(l.id) ?? { members: 0, clicks: 0 }) }))
      .sort((a, b) => b.clicks - a.clicks || a.label.localeCompare(b.label)),
    people: people.map((p) => ({
      memberId: p.member.id, name: p.member.name, email: p.member.email,
      link: label.get(p.linkId)?.label ?? '', clicks: p.clickCount, firstClickedAt: p.firstClickedAt, lastClickedAt: p.lastClickedAt,
    })),
    more: Math.max(0, peopleTotal - people.length),
  });
});
