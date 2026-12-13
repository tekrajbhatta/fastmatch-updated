import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { buildMemberWhere } from '@/lib/memberFilter';
import { memberFilterFromParams, memberFilterToParams, describeMemberFilter } from '@/lib/memberFilterParams';
import { blastFilterSchema } from '@/lib/campaigns/fields';
import { otherSavedFilterParts } from '@/lib/campaigns/sendTabFilter';
import { eventInLink, linkLabel } from '@/lib/campaigns/clickLabels';

/**
 * Blast clicks in the admin (Gil, Dec 2026, batch 4): the blast's Clicks tab,
 * and the Members list's "Clicked a blast" filter, which a blast made from
 * that list must keep (or it would go to everyone else too).
 */

const h = vi.hoisted(() => ({ admin: null as any, queries: [] as string[] }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    blastLink: { findMany: vi.fn(async () => [{ id: 'L1', url: 'https://fastmatch.com.au/events/e1' }, { id: 'L2', url: 'https://fastmatch.com.au/events' }]) },
    $queryRaw: vi.fn(async (strings: TemplateStringsArray) => {
      const text = strings.join('?');
      h.queries.push(text);
      // The choices' "N members clicked", per blast; otherwise one blast's totals.
      if (/GROUP BY l.`campaignId`/.test(text)) return [{ campaignId: 'c2', clickers: BigInt(7) }];
      return [{ members: BigInt(2), clicks: BigInt(5) }];
    }),
    campaign: {
      findMany: vi.fn(async () => [
        { id: 'c1', title: 'Day 1', sends: [{ startedAt: new Date('2026-11-30T02:00:00Z') }] },
        { id: 'c3', title: 'Never sent', sends: [] },
        { id: 'c2', title: 'Day 2', sends: [{ startedAt: new Date('2026-11-30T20:41:00Z') }] },
      ]),
    },
    blastClick: {
      findMany: vi.fn(async () => [
        { linkId: 'L1', clickCount: 3, firstClickedAt: new Date('2026-12-01T00:00:00Z'), lastClickedAt: new Date('2026-12-01T01:00:00Z'), member: { id: 'm1', name: 'Olivia', email: 'olivia@example.com' } },
        { linkId: 'L2', clickCount: 2, firstClickedAt: new Date('2026-12-01T00:30:00Z'), lastClickedAt: new Date('2026-12-01T00:40:00Z'), member: { id: 'm2', name: 'Sam', email: 'sam@example.com' } },
      ]),
      count: vi.fn(async () => 2),
      groupBy: vi.fn(async () => [{ linkId: 'L1', _count: { _all: 1 }, _sum: { clickCount: 3 } }, { linkId: 'L2', _count: { _all: 1 }, _sum: { clickCount: 2 } }]),
    },
    event: { findMany: vi.fn(async () => [{ id: 'e1', number: 7, name: '28-40 years', startsAt: new Date('2026-12-11T08:00:00Z'), city: { name: 'Sydney' } }]) },
  },
}));
vi.mock('@/lib/auth', async (orig) => ({
  ...(await orig<typeof import('@/lib/auth')>()),
  requireAdmin: vi.fn(async () => h.admin),
}));

beforeEach(() => { h.admin = null; h.queries = []; });

describe('"Clicked a link in" on the Members list (a blast, or any)', () => {
  it('one blast means a click on one of its own links; "any" (or true, as saved before Dec 2026) any blast\'s', () => {
    expect(buildMemberWhere({ clickedBlast: 'cm123' })).toMatchObject({ blastClicks: { some: { link: { campaignId: 'cm123' } } } });
    expect(buildMemberWhere({ clickedBlast: 'any' })).toMatchObject({ blastClicks: { some: {} } });
    expect(buildMemberWhere({ clickedBlast: true })).toMatchObject({ blastClicks: { some: {} } });
    expect(buildMemberWhere({})).not.toHaveProperty('blastClicks');
  });

  it('travels in the address (an earlier link\'s "1" still meaning any), and says which in "Filter currently applied"', () => {
    const f = memberFilterFromParams(new URLSearchParams('cityId=syd&clickedBlast=cm123'));
    expect(f).toMatchObject({ cityId: 'syd', clickedBlast: 'cm123' });
    expect(memberFilterToParams(f).get('clickedBlast')).toBe('cm123');
    expect(memberFilterFromParams(new URLSearchParams('clickedBlast=1')).clickedBlast).toBe('any');
    expect(memberFilterFromParams(new URLSearchParams('clickedBlast=any')).clickedBlast).toBe('any');
    for (const bad of ['', 'a b', '<x>', 'x'.repeat(65)]) expect(memberFilterFromParams(new URLSearchParams({ clickedBlast: bad })).clickedBlast, bad).toBeUndefined();
    expect(describeMemberFilter({ clickedBlast: 'cm123' }, undefined, 'We’re back!!')).toEqual(['Clicked a link in “We’re back!!”']);
    expect(describeMemberFilter({ clickedBlast: 'cm123' })).toEqual(['Clicked a link in “a chosen blast”']);
    expect(describeMemberFilter({ clickedBlast: 'any' })).toEqual(['Clicked a link in any blast']);
  });

  it('a blast made from that list keeps it (old saved ones too), and its Send tab shows it with a Remove button', () => {
    expect(blastFilterSchema.parse({ cityId: 'syd', clickedBlast: 'cm123' })).toEqual({ cityId: 'syd', clickedBlast: 'cm123' });
    expect(blastFilterSchema.parse({ clickedBlast: true })).toEqual({ clickedBlast: true });
    expect(blastFilterSchema.safeParse({ clickedBlast: 'not an id!' }).success).toBe(false);
    expect(otherSavedFilterParts({ clickedBlast: 'cm123' })).toEqual([{ key: 'clickedBlast', label: 'Clicked a link in “a chosen blast”' }]);
    expect(otherSavedFilterParts({ clickedBlast: true })).toEqual([{ key: 'clickedBlast', label: 'Clicked a link in any blast' }]);
  });
});

describe('the "Clicked a link in" choices', () => {
  const list = async () => {
    const { GET } = await import('@/app/api/admin/members/clicked-blasts/route');
    return GET(new NextRequest('https://fastmatch.com.au/api/admin/members/clicked-blasts'));
  };

  it('are Gil\'s only', async () => {
    expect((await list()).status).toBe(403);
  });

  it('are the blasts with tracked links, the most recently sent first, each with how many members clicked', async () => {
    h.admin = { id: 'gil', isAdmin: true };
    const body = await (await list()).json();
    expect(body.map((b: any) => [b.title, b.clickers])).toEqual([['Day 2', 7], ['Day 1', 0], ['Never sent', 0]]);
  });
});

describe('naming a clicked link', () => {
  it('an event page by the event, the events page and the homepage by name, anything else by where it is', () => {
    expect(eventInLink('https://fastmatch.com.au/events/cm123')).toEqual({ id: 'cm123' });
    expect(eventInLink('https://fastmatch.com.au/events/speed-dating-35-to-50-sydney-34?code=X')).toEqual({ number: 34 });
    expect(eventInLink('https://fastmatch.com.au/events/cm123/checkin')).toBeNull();
    expect(eventInLink('https://fastmatch.com.au/events')).toBeNull();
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
