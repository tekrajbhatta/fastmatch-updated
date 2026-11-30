import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { ownDetailsChanged, type OwnDetails } from '@/lib/memberActivity';
import { memberSortFromParams, withMemberSort, nextMemberSort, memberOrderBy, activityTime, activityTimeCsv } from '@/lib/memberSort';

/**
 * Member activity for the admin (Gil, Dec 2026, batch 1): when each member
 * last logged in, and last changed their own details. The database, rate
 * limits, email and texts are stood in for; the routes run for real.
 */

const h = vi.hoisted(() => ({
  members: [] as any[],
  updates: [] as any[],
  updateManys: [] as any[],
  findManyArgs: [] as any[],
  session: null as any,
  admin: null as any,
  staff: null as any,
}));

const findMember = (where: any) =>
  h.members.find((m) => (where.id && m.id === where.id) || (where.email && m.email.toLowerCase() === String(where.email).toLowerCase())) ?? null;

vi.mock('@/lib/prisma', () => ({
  prisma: {
    member: {
      findUnique: vi.fn(async ({ where }: any) => findMember(where)),
      findUniqueOrThrow: vi.fn(async ({ where }: any) => findMember(where)),
      findMany: vi.fn(async (args: any) => { h.findManyArgs.push(args); return h.members; }),
      count: vi.fn(async () => h.members.length),
      update: vi.fn(async ({ where, data }: any) => { h.updates.push({ where, data }); return { ...findMember(where), ...data }; }),
      updateMany: vi.fn(async (args: any) => { h.updateManys.push(args); return { count: 1 }; }),
    },
    city: { findUnique: vi.fn(async ({ where }: any) => (where.id === 'city-1' || where.id === 'city-2' ? { id: where.id } : null)) },
    match: { count: vi.fn(async () => 0) },
  },
}));
vi.mock('@/lib/rateLimit', async (orig) => ({
  ...(await orig<typeof import('@/lib/rateLimit')>()),
  clientIp: () => '203.0.113.5',
  hitRateLimit: vi.fn(async () => ({ allowed: true, count: 1, retryAfterSeconds: 60 })),
  isRateLimited: vi.fn(async () => false),
  clearRateLimit: vi.fn(async () => {}),
  clearLoginLock: vi.fn(async () => {}),
}));
vi.mock('@/lib/emails/send', () => ({ sendEmail: vi.fn(async () => {}) }));
vi.mock('@/lib/memberVerification', () => ({ sendMobileVerification: vi.fn(async () => true) }));
vi.mock('@/lib/memberSearch', () => ({ withMobileMatches: async (f: unknown) => f }));
vi.mock('@/lib/auth', async (orig) => ({
  ...(await orig<typeof import('@/lib/auth')>()),
  getSessionMember: vi.fn(async () => h.session),
  requireAdmin: vi.fn(async () => h.admin),
}));
vi.mock('@/lib/staff', async (orig) => ({
  ...(await orig<typeof import('@/lib/staff')>()),
  requireStaff: vi.fn(async () => h.staff),
}));

const req = (method: string, url: string, body?: unknown) =>
  new NextRequest(`https://fastmatch.test${url}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }) });

function memberRow(over: Record<string, unknown> = {}) {
  return {
    id: 'm1', email: 'olivia@example.com', passwordHash: '', emailVerified: true, mobileVerified: true,
    name: 'Olivia Smith', gender: 'FEMALE', dateOfBirth: new Date('1990-01-01T00:00:00Z'), mobile: '0412 345 678', cityId: 'city-1',
    agreedTerms: true, marketingOptIn: true, contactMethod: 'EMAIL_AND_SMS', emailBounced: false, isAdmin: false, isFranchisee: false,
    franchiseFrom: null, franchiseTill: null, awaitingPasswordSetup: false, passwordSetByAdmin: false,
    lastLoginAt: null, profileUpdatedAt: null, createdAt: new Date('2026-01-01T00:00:00Z'), city: { name: 'Sydney' },
    ...over,
  };
}

beforeAll(() => { process.env.JWT_SECRET = 'test-secret-for-member-activity'; });
beforeEach(() => {
  h.members = []; h.updates = []; h.updateManys = []; h.findManyArgs = [];
  h.session = null; h.admin = null; h.staff = null;
});

describe('did the member change their own details?', () => {
  const before: OwnDetails = { name: 'Olivia Smith', mobile: '0412 345 678', cityId: 'city-1', dateOfBirth: new Date('1990-01-01T00:00:00Z'), marketingOptIn: true };

  it('not when the same details are saved again (spaces around them don\'t count)', () => {
    expect(ownDetailsChanged(before, { ...before })).toBe(false);
    expect(ownDetailsChanged(before, { name: ' Olivia Smith ', mobile: '0412 345 678 ' })).toBe(false);
    expect(ownDetailsChanged({ ...before, cityId: null }, { cityId: '' })).toBe(false);
    expect(ownDetailsChanged(before, {})).toBe(false);
  });

  it('when any one of them changes', () => {
    expect(ownDetailsChanged(before, { name: 'Olivia Jones' })).toBe(true);
    expect(ownDetailsChanged(before, { mobile: '0498 765 432' })).toBe(true);
    expect(ownDetailsChanged(before, { cityId: 'city-2' })).toBe(true);
    expect(ownDetailsChanged(before, { dateOfBirth: new Date('1991-01-01T00:00:00Z') })).toBe(true);
    expect(ownDetailsChanged(before, { marketingOptIn: false })).toBe(true);
  });
});

describe('sorting the Members list by activity', () => {
  it('reads the sort from the query string, ignoring anything else', () => {
    expect(memberSortFromParams(new URLSearchParams('sort=lastLogin&dir=asc'))).toEqual({ by: 'lastLogin', dir: 'asc' });
    expect(memberSortFromParams(new URLSearchParams('sort=profileUpdated'))).toEqual({ by: 'profileUpdated', dir: 'desc' });
    expect(memberSortFromParams(new URLSearchParams('sort=passwordHash&dir=asc'))).toBeNull();
    expect(memberSortFromParams(new URLSearchParams(''))).toBeNull();
  });

  it('keeps the filter when the sort changes, and takes the sort out for the usual order', () => {
    expect(withMemberSort('cityId=syd&ageMin=40', { by: 'lastLogin', dir: 'desc' })).toBe('cityId=syd&ageMin=40&sort=lastLogin&dir=desc');
    expect(withMemberSort('cityId=syd&sort=lastLogin&dir=desc', null)).toBe('cityId=syd');
  });

  it('a heading cycles latest first, earliest first, then the usual order', () => {
    expect(nextMemberSort(null, 'lastLogin')).toEqual({ by: 'lastLogin', dir: 'desc' });
    expect(nextMemberSort({ by: 'lastLogin', dir: 'desc' }, 'lastLogin')).toEqual({ by: 'lastLogin', dir: 'asc' });
    expect(nextMemberSort({ by: 'lastLogin', dir: 'asc' }, 'lastLogin')).toBeNull();
    expect(nextMemberSort({ by: 'lastLogin', dir: 'asc' }, 'profileUpdated')).toEqual({ by: 'profileUpdated', dir: 'desc' });
  });

  it('puts members who never logged in last either way, then newest members', () => {
    expect(memberOrderBy(null)).toEqual([{ createdAt: 'desc' }]);
    expect(memberOrderBy({ by: 'lastLogin', dir: 'desc' })).toEqual([{ lastLoginAt: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }]);
    expect(memberOrderBy({ by: 'profileUpdated', dir: 'asc' })).toEqual([{ profileUpdatedAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }, { id: 'asc' }]);
  });

  it('shows the time on Sydney\'s clock, and "Never" when there isn\'t one', () => {
    const at = new Date('2026-11-30T22:15:00Z'); // 9:15 am on 1 Dec in Sydney (AEDT)
    expect(activityTime(at, 'Australia/Sydney')).toBe('1 Dec 2026, 9:15 am');
    expect(activityTime(null, 'Australia/Sydney')).toBe('Never');
    expect(activityTimeCsv(at, 'Australia/Sydney')).toBe('2026-12-01 09:15');
    expect(activityTimeCsv(null, 'Australia/Sydney')).toBe('');
  });
});

describe('last login', () => {
  it('is recorded when the password is right, and not when it\'s wrong', async () => {
    h.members = [memberRow({ passwordHash: await bcrypt.hash('secret-pass-1', 4) })];
    const { POST } = await import('@/app/api/auth/login/route');

    const wrong = await POST(req('POST', '/api/auth/login', { email: 'olivia@example.com', password: 'not-the-password' }));
    expect(wrong.status).toBe(401);
    expect(h.updates.filter((u) => 'lastLoginAt' in u.data)).toHaveLength(0);

    const right = await POST(req('POST', '/api/auth/login', { email: 'olivia@example.com', password: 'secret-pass-1' }));
    expect(right.status).toBe(200);
    expect(h.updates).toEqual([{ where: { id: 'm1' }, data: { lastLoginAt: expect.any(Date) } }]);
  });
});

describe('profile updated: only the member\'s own changes', () => {
  const save = async (body: Record<string, unknown>) => {
    const { PATCH } = await import('@/app/api/account/profile/route');
    return PATCH(req('PATCH', '/api/account/profile', { name: 'Olivia Smith', email: 'olivia@example.com', mobile: '0412 345 678', cityId: 'city-1', dateOfBirth: '1990-01-01', ...body }));
  };

  it('Edit profile saved with nothing changed: no time', async () => {
    h.members = [memberRow()];
    h.session = h.members[0];
    expect((await save({})).status).toBe(200);
    expect(h.updates[0].data).not.toHaveProperty('profileUpdatedAt');
  });

  it('Edit profile with a new name, city or mobile: the time', async () => {
    for (const change of [{ name: 'Olivia Jones' }, { cityId: 'city-2' }, { mobile: '0498 765 432' }]) {
      h.members = [memberRow()];
      h.session = h.members[0];
      h.updates = [];
      expect((await save(change)).status).toBe(200);
      expect(h.updates[0].data.profileUpdatedAt, JSON.stringify(change)).toBeInstanceOf(Date);
    }
  });

  it('turning event news and offers on or off on My account: the time, only when it changes', async () => {
    h.members = [memberRow()];
    h.session = h.members[0];
    const { POST: off } = await import('@/app/api/account/unsubscribe/route');
    const { POST: on } = await import('@/app/api/account/subscribe/route');
    await off(req('POST', '/api/account/unsubscribe'));
    await on(req('POST', '/api/account/subscribe'));
    expect(h.updateManys).toEqual([
      { where: { id: 'm1', marketingOptIn: true }, data: { marketingOptIn: false, profileUpdatedAt: expect.any(Date) } },
      { where: { id: 'm1', marketingOptIn: false }, data: { marketingOptIn: true, profileUpdatedAt: expect.any(Date) } },
    ]);
  });

  it('Gil editing a member never moves it', async () => {
    h.members = [memberRow()];
    h.admin = memberRow({ id: 'gil', isAdmin: true });
    const { PATCH } = await import('@/app/api/admin/members/[id]/route');
    const res = await PATCH(
      req('PATCH', '/api/admin/members/m1', { name: 'Olivia Jones', email: 'olivia@example.com', mobile: '0412 345 678', gender: 'FEMALE', dateOfBirth: '1990-01-01', cityId: 'city-2', marketingOptIn: false }),
      { params: Promise.resolve({ id: 'm1' }) },
    );
    expect(res.status).toBe(200);
    expect(h.updates).toHaveLength(1);
    expect(h.updates[0].data).not.toHaveProperty('profileUpdatedAt');
    expect(h.updates[0].data).not.toHaveProperty('lastLoginAt');
  });
});

describe('the Members list and its CSV export', () => {
  it('Gil gets both times and can sort by them', async () => {
    h.members = [memberRow()];
    h.staff = { member: memberRow({ id: 'gil', isAdmin: true }), isAdmin: true, cityIds: null, agreement: null };
    const { GET } = await import('@/app/api/admin/members/route');
    await GET(req('GET', '/api/admin/members?sort=lastLogin&dir=desc'));
    expect(h.findManyArgs[0].select).toMatchObject({ lastLoginAt: true, profileUpdatedAt: true });
    expect(h.findManyArgs[0].orderBy).toEqual([{ lastLoginAt: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }]);
  });

  it('"Clicked a blast" filters Gil\'s list, and is ignored on a franchisee\'s (batch 4)', async () => {
    h.members = [memberRow()];
    const { GET } = await import('@/app/api/admin/members/route');
    h.staff = { member: memberRow({ id: 'gil', isAdmin: true }), isAdmin: true, cityIds: null, agreement: null };
    await GET(req('GET', '/api/admin/members?clickedBlast=1'));
    expect(h.findManyArgs[0].where).toMatchObject({ blastClicks: { some: {} } });
    h.staff = { member: memberRow({ id: 'fr', isFranchisee: true }), isAdmin: false, cityIds: ['city-1'], agreement: null };
    await GET(req('GET', '/api/admin/members?clickedBlast=1'));
    expect(h.findManyArgs[1].where).not.toHaveProperty('blastClicks');
  });

  it('a franchisee\'s list has neither, and its order doesn\'t change', async () => {
    h.members = [memberRow()];
    h.staff = { member: memberRow({ id: 'fr', isFranchisee: true }), isAdmin: false, cityIds: ['city-1'], agreement: null };
    const { GET } = await import('@/app/api/admin/members/route');
    await GET(req('GET', '/api/admin/members?sort=lastLogin&dir=desc'));
    expect(h.findManyArgs[0].select).not.toHaveProperty('lastLoginAt');
    expect(h.findManyArgs[0].select).not.toHaveProperty('profileUpdatedAt');
    expect(h.findManyArgs[0].orderBy).toEqual([{ createdAt: 'desc' }]);
  });

  it('the export has both, on Sydney\'s clock, empty for never, in the list\'s order', async () => {
    h.members = [memberRow({ lastLoginAt: new Date('2026-11-30T22:15:00Z'), profileUpdatedAt: null })];
    h.admin = memberRow({ id: 'gil', isAdmin: true });
    const { GET } = await import('@/app/api/admin/members/export/route');
    const res = await GET(req('GET', '/api/admin/members/export?sort=profileUpdated&dir=asc'));
    const [header, row] = (await res.text()).split('\n');
    expect(header).toBe('Name,Email,Gender,City,Mobile,Date of Birth,Registered,Last Login,Profile Updated');
    // Every cell quoted, as in the rest of the export.
    expect(row.endsWith(',"2026-12-01 09:15",""'), row).toBe(true);
    expect(h.findManyArgs[0].orderBy).toEqual([{ profileUpdatedAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }, { id: 'asc' }]);
  });
});
