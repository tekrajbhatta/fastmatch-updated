import { readFileSync } from 'fs';
import path from 'path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { adDesignSchema, adWhen, designForEvent, eventAdName, eventAdWords, EXAMPLE_WORDS, newEventDesign, updatedDesign } from '@/lib/socialAd';

/** Social Ads (Gil, 20 Dec 2026): saved ads, and using one for another event. */

const base = { number: 37, cityId: 'syd', status: 'UPCOMING', maxMen: 12, maxWomen: 12, ratingAudience: 'OPPOSITE_GENDER', city: { name: 'Sydney' } };
const valentines = { ...base, id: 'ev1', name: '45 to 60 years', startsAt: '2027-02-09T08:00:00.000Z', ageMin: 45, ageMax: 60, theme: { name: 'Valentines Day Speed Dating' }, venue: { name: 'The Nags Head' } };
const perth = { ...base, id: 'ev2', number: 40, cityId: 'per', name: '28 to 40 years', startsAt: '2027-03-05T11:00:00.000Z', ageMin: 28, ageMax: 40, maxWomen: 15, theme: { name: 'Speed dating' }, venue: { name: 'Bar & Co' }, city: { name: 'Perth' } };

const h = vi.hoisted(() => ({ staff: null as any, ads: [] as any[], events: [] as any[] }));
const matches = (a: any, where: any) => Object.entries(where).every(([k, v]) => a[k] === v);
vi.mock('@/lib/prisma', () => ({
  prisma: {
    event: { findUnique: vi.fn(async ({ where }: any) => h.events.find((e) => e.id === where.id) ?? null) },
    socialAd: {
      findFirst: vi.fn(async ({ where }: any) => { const a = h.ads.find((x) => matches(x, where)); return a ? { ...a, event: h.events.find((e) => e.id === a.eventId) ?? null } : null; }),
      findMany: vi.fn(async ({ where }: any) => h.ads.filter((x) => matches(x, where)).map((a) => ({ ...a, event: null, createdBy: { name: 'Someone' } }))),
      count: vi.fn(async ({ where }: any) => h.ads.filter((x) => matches(x, where)).length),
      create: vi.fn(async ({ data }: any) => { const a = { id: `new${h.ads.length}`, updatedAt: new Date(), ...data }; h.ads.push(a); return a; }),
      update: vi.fn(async ({ where, data }: any) => Object.assign(h.ads.find((x) => x.id === where.id), data)),
      deleteMany: vi.fn(async ({ where }: any) => { const n = h.ads.length; h.ads = h.ads.filter((x) => !matches(x, where)); return { count: n - h.ads.length }; }),
    },
  },
}));
vi.mock('@/lib/staff', async (orig) => ({ ...(await orig<typeof import('@/lib/staff')>()), requireStaff: vi.fn(async () => h.staff) }));

const gil = { member: { id: 'gil' }, isAdmin: true, cityIds: null, agreement: null };
const perthFranchisee = { member: { id: 'fran' }, isAdmin: false, cityIds: ['per'], agreement: null };
const req = (method = 'GET', body?: unknown) => new NextRequest('https://fastmatch.test/api/admin/social-ads', { method, ...(body ? { body: JSON.stringify(body) } : {}) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  h.staff = gil;
  h.events = [valentines, perth];
  h.ads = [{ id: 'a1', name: eventAdName(valentines), design: newEventDesign(valentines), eventId: 'ev1', createdById: 'gil', picture: null, updatedAt: new Date() }];
});

describe('an event’s words', () => {
  it('are its type, ages, venue, date on its city’s clock, and how many people to meet', () => {
    expect(eventAdWords(valentines)).toEqual({ head: 'Valentines Day Speed Dating', venue: 'Ages 45–60 · The Nags Head\nTue 9 Feb, 7:00pm', sub: 'Meet up to 12 singles, 5 minutes each.' });
    expect(adWhen('2026-11-18T08:30:00.000Z', 'Perth')).toBe('Wed 18 Nov, 4:30pm');
  });
  it('say nothing about dates for an event with no matches (a day at the races)', () => {
    expect(eventAdWords({ ...valentines, ratingAudience: 'NO_MATCHES' }).sub).toBe('');
  });
  it('start a new ad that can be saved as it is', () => {
    expect(adDesignSchema.safeParse(newEventDesign(valentines)).success).toBe(true);
  });
  it('the example standing in for them is the Ad Maker’s own "Event night"', () => {
    const page = readFileSync(path.resolve(__dirname, '../../app/admin/ad-maker/ad-maker.html'), 'utf8');
    const night = /\{n:'Event night'.*\}/.exec(page)![0];
    for (const w of Object.values(EXAMPLE_WORDS)) expect(night).toContain(w.replace('\n', '\\n').replace('–', '\\u2013'));
  });
});

describe('an ad used for another event', () => {
  const ad = newEventDesign(valentines);

  it('takes its title, ages, venue, date and numbers, and keeps the rest', () => {
    const d = designForEvent({ ...ad, code: 'LOVE20', offerText: '20% off', tpl: 'classic', photo: `${'a'.repeat(32)}.jpg` }, perth);
    expect(d).toMatchObject({ head: 'Speed dating', venue: 'Ages 28–40 · Bar & Co\nFri 5 Mar, 7:00pm', sub: 'Meet up to 15 singles, 5 minutes each.', code: 'LOVE20', offerText: '20% off', tpl: 'classic', photo: `${'a'.repeat(32)}.jpg` });
    expect(d.auto).toEqual(eventAdWords(perth));
  });

  it('keeps a headline Gil wrote, but never the old date', () => {
    const d = designForEvent({ ...ad, head: '<!--rich--><div>Love is in the <span style="color:#ffd43b">air</span></div>', venue: 'Ages 45–60, Glebe\nTue 9 Feb' }, perth);
    expect(d.head).toContain('Love is in the');
    expect(d.venue).toBe('Ages 28–40 · Bar & Co\nFri 5 Mar, 7:00pm');
    // And again for a third event: still his.
    expect(designForEvent(d, valentines).head).toBe(d.head);
  });

  it('formatting doesn’t make the event’s own words his, and stays on the new ones', () => {
    const big = 'font-weight:bold;font-size:24px';
    const d = designForEvent({
      ...ad, head: `<!--rich--><div><span style="${big}">Valentines Day Speed Dating</span></div>`,
      venue: '<!--rich--><div><span style="color:#ffffff">Ages 45–60 · </span>The</div><div><span style="color:#ffd43b">Tue 9 Feb, 7:00pm</span></div>',
    }, perth);
    expect(d.head).toBe(`<!--rich--><div><span style="${big}">Speed dating</span></div>`);
    expect(d.venue).toBe('<!--rich--><div><span style="color:#ffffff">Ages 28–40 · Bar &amp; Co</span></div><div><span style="color:#ffd43b">Fri 5 Mar, 7:00pm</span></div>');
  });

  it('for no event has no date; a general ad used for an event gets one and keeps its words', () => {
    const general = designForEvent(ad, null);
    expect(general.venue).toBe('');
    const offer = { ...general, head: 'We’re back!!', sub: 'New events and new technology.' };
    expect(designForEvent(offer, perth)).toMatchObject({ head: 'We’re back!!', sub: 'New events and new technology.', venue: 'Ages 28–40 · Bar & Co\nFri 5 Mar, 7:00pm' });
  });

  it('is offered its event’s new details only when they changed', () => {
    const mine = { ...ad, venue: 'Ages 45–60, The Nags Head, Glebe' };
    expect(updatedDesign(mine, valentines)).toBeNull();
    expect(updatedDesign(mine, null)).toBeNull();
    expect(updatedDesign(mine, { ...valentines, startsAt: '2027-02-16T08:00:00.000Z' })?.venue).toBe('Ages 45–60 · The Nags Head\nTue 16 Feb, 7:00pm');
  });
});

describe('what can be saved', () => {
  it('not a photo from elsewhere, a made-up colour or a page of text', () => {
    const d = newEventDesign(valentines);
    for (const bad of [{ photo: 'https://evil.test/x.jpg' }, { photo: '../../.env' }, { boxes: { ...d.boxes, book: 'red;background:url(x)' } }, { head: 'x'.repeat(10_001) }, { tpl: 'other' }]) {
      expect(adDesignSchema.safeParse({ ...d, ...bad }).success, JSON.stringify(bad).slice(0, 60)).toBe(false);
    }
  });
});

describe('the Social Ads API', () => {
  const copy = async (id: string, eventId: string | null) => (await import('@/app/api/admin/social-ads/[id]/copy/route')).POST(req('POST', { eventId }), ctx(id));
  const one = () => import('@/app/api/admin/social-ads/[id]/route');

  it('is for staff only', async () => {
    h.staff = null;
    expect((await (await import('@/app/api/admin/social-ads/route')).GET(req())).status).toBe(403);
    expect((await copy('a1', 'ev2')).status).toBe(403);
    expect((await (await one()).DELETE(req('DELETE'), ctx('a1'))).status).toBe(403);
    expect(h.ads).toHaveLength(1);
  });

  it('using an ad for another event makes a new one and leaves the first as it was', async () => {
    const before = JSON.stringify(h.ads[0]);
    expect((await copy('a1', 'ev2')).status).toBe(201);
    expect(JSON.stringify(h.ads[0])).toBe(before);
    expect(h.ads[1]).toMatchObject({ eventId: 'ev2', name: 'Speed dating, 28 to 40 years', design: { head: 'Speed dating' } });
  });

  it('a copy for the same event is exact, and named as one; a name Gil gave stays', async () => {
    await copy('a1', 'ev1');
    expect(h.ads[1]).toMatchObject({ name: 'Valentines Day Speed Dating, 45 to 60 years (copy)', design: h.ads[0].design });
    h.ads[0].name = 'Red roses';
    await copy('a1', 'ev2');
    expect(h.ads[2].name).toBe('Red roses');
  });

  it('a franchisee sees, changes and copies only their own, for their own events', async () => {
    h.staff = perthFranchisee;
    const r = await one();
    expect((await r.GET(req(), ctx('a1'))).status).toBe(404);
    expect((await r.PATCH(req('PATCH', { name: 'Mine now' }), ctx('a1'))).status).toBe(404);
    expect((await r.DELETE(req('DELETE'), ctx('a1'))).status).toBe(404);
    expect((await copy('a1', 'ev2')).status).toBe(404);
    h.ads.push({ id: 'a2', name: 'P', design: newEventDesign(perth), eventId: 'ev2', createdById: 'fran', picture: null, updatedAt: new Date() });
    expect((await copy('a2', 'ev1')).status).toBe(404); // Sydney's event
    const list = await (await (await import('@/app/api/admin/social-ads/route')).GET(req())).json();
    expect(list.map((a: any) => a.id)).toEqual(['a2']);
    expect(h.ads[0].name).not.toBe('Mine now');
  });
});
