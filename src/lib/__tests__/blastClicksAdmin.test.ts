import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { buildMemberWhere } from '@/lib/memberFilter';
import { memberFilterFromParams, memberFilterToParams, describeMemberFilter } from '@/lib/memberFilterParams';
import { blastFilterSchema } from '@/lib/campaigns/fields';
import { otherSavedFilterParts } from '@/lib/campaigns/sendTabFilter';
import { eventIdInLink, linkLabel } from '@/lib/campaigns/clickLabels';

/**
 * Blast clicks in the admin (Gil, Dec 2026, batch 4): the blast's Clicks tab,
 * and the Members list's "Clicked a blast" filter, which a blast made from
 * that list must keep (or it would go to everyone else too).
 */

const h = vi.hoisted(() => ({ admin: null as any, queries: [] as string[] }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    blastLink: { findMany: vi.fn(async () => [{ id: 'L1', url: 'https://fastmatch.com.au/events/e1' }, { id: 'L2', url: 'https://fastmatch.com.au/events' }]) },
    $queryRaw: vi.fn(async (strings: TemplateStringsArray) => { h.queries.push(strings.join('?')); return [{ members: BigInt(2), clicks: BigInt(5) }]; }),
    blastClick: {
      findMany: vi.fn(async () => [
        { linkId: 'L1', clickCount: 3, firstClickedAt: new Date('2026-12-01T00:00:00Z'), lastClickedAt: new Date('2026-12-01T01:00:00Z'), member: { id: 'm1', name: 'Olivia', email: 'olivia@example.com' } },
        { linkId: 'L2', clickCount: 2, firstClickedAt: new Date('2026-12-01T00:30:00Z'), lastClickedAt: new Date('2026-12-01T00:40:00Z'), member: { id: 'm2', name: 'Sam', email: 'sam@example.com' } },
      ]),
      count: vi.fn(async () => 2),
      groupBy: vi.fn(async () => [{ linkId: 'L1', _count: { _all: 1 }, _sum: { clickCount: 3 } }, { linkId: 'L2', _count: { _all: 1 }, _sum: { clickCount: 2 } }]),
    },
    event: { findMany: vi.fn(async () => [{ id: 'e1', name: '28-40 years', startsAt: new Date('2026-12-11T08:00:00Z'), city: { name: 'Sydney' } }]) },
  },
}));
vi.mock('@/lib/auth', async (orig) => ({
  ...(await orig<typeof import('@/lib/auth')>()),
  requireAdmin: vi.fn(async () => h.admin),
}));

beforeEach(() => { h.admin = null; h.queries = []; });

describe('"Clicked a blast" on the Members list', () => {
  it('means members with a click on any blast link', () => {
    expect(buildMemberWhere({ clickedBlast: true })).toMatchObject({ blastClicks: { some: {} } });
    expect(buildMemberWhere({})).not.toHaveProperty('blastClicks');
  });

  it('travels in the address, and says so in "Filter currently applied"', () => {
    const f = memberFilterFromParams(new URLSearchParams('cityId=syd&clickedBlast=1'));
    expect(f).toMatchObject({ cityId: 'syd', clickedBlast: true });
    expect(memberFilterToParams(f).get('clickedBlast')).toBe('1');
    expect(memberFilterFromParams(new URLSearchParams('clickedBlast=yes')).clickedBlast).toBeUndefined();
    expect(describeMemberFilter({ clickedBlast: true })).toEqual(['Clicked a blast']);
  });

  it('a blast made from that list keeps it, and its Send tab shows it with a Remove button', () => {
    const saved = blastFilterSchema.parse({ cityId: 'syd', clickedBlast: true });
    expect(saved).toEqual({ cityId: 'syd', clickedBlast: true });
    expect(otherSavedFilterParts(saved)).toEqual([{ key: 'clickedBlast', label: 'Clicked a blast' }]);
  });
});

describe('naming a clicked link', () => {
  it('an event page by the event, the events page and the homepage by name, anything else by where it is', () => {
    expect(eventIdInLink('https://fastmatch.com.au/events/cm123')).toBe('cm123');
    expect(eventIdInLink('https://fastmatch.com.au/events/cm123/checkin')).toBeNull();
    expect(eventIdInLink('https://fastmatch.com.au/events')).toBeNull();
    expect(linkLabel('https://fastmatch.com.au/events/cm123', { name: '28-40 years', date: '11 Dec 2026' })).toBe('28-40 years, 11 Dec 2026');
    expect(linkLabel('https://fastmatch.com.au/events/')).toBe('Events page');
    expect(linkLabel('https://fastmatch.com.au/')).toBe('Home page');
    expect(linkLabel('https://fastmatch.com.au/contact?x=1')).toBe('/contact?x=1');
  });
});

describe('the blast\'s Clicks tab', () => {
  const get = async () => {
    const { GET } = await import('@/app/api/admin/campaigns/[id]/clicks/route');
    return GET(new NextRequest('https://fastmatch.com.au/api/admin/campaigns/c1/clicks'), { params: Promise.resolve({ id: 'c1' }) });
  };

  it('is Gil\'s only', async () => {
    expect((await get()).status).toBe(403);
  });

  it('gives the totals, each link (most clicked first, events by name) and who clicked', async () => {
    h.admin = { id: 'gil', isAdmin: true };
    const body = await (await get()).json();
    expect(body.members).toBe(2);
    expect(body.clicks).toBe(5);
    expect(body.links).toEqual([
      { id: 'L1', url: 'https://fastmatch.com.au/events/e1', label: '28-40 years, 11 Dec 2026', members: 1, clicks: 3 },
      { id: 'L2', url: 'https://fastmatch.com.au/events', label: 'Events page', members: 1, clicks: 2 },
    ]);
    expect(body.people.map((p: any) => [p.name, p.link, p.clicks])).toEqual([['Olivia', '28-40 years, 11 Dec 2026', 3], ['Sam', 'Events page', 2]]);
    expect(body.more).toBe(0);
    // Counted for this blast only.
    expect(h.queries[0]).toMatch(/COUNT\(DISTINCT c.`memberId`\)[\s\S]*WHERE l.`campaignId` = \?/);
  });
});
