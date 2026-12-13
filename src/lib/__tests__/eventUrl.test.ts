import { describe, it, expect, vi, beforeEach } from 'vitest';
import { eventNumberInSlug, eventPath } from '@/lib/eventUrl';
import { findEvent, toCurrentEventAddress } from '@/lib/eventAddress';

/** Readable event addresses (Dec 2026): /events/speed-dating-35-to-50-sydney-34. */

const ID = 'cmw7f9kit0001ggaoae4d69me';
const event = {
  id: ID, number: 34, draft: false, visibility: 'PUBLIC', ageMin: 35, ageMax: 50, theme: { name: 'Speed dating' }, city: { name: 'Sydney' },
};
const h = vi.hoisted(() => ({ events: [] as any[], asked: '' }));
vi.mock('@/lib/prisma', () => ({
  prisma: { event: { findUnique: vi.fn(async ({ where }: any) => h.events.find((e) => Object.entries(where).every(([k, v]) => e[k] === v)) ?? null) } },
}));
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-fm-path': h.asked }) }));
vi.mock('next/navigation', async (orig) => ({ ...(await orig<typeof import('next/navigation')>()), permanentRedirect: (to: string) => { throw new Error(`to ${to}`); } }));
beforeEach(() => { h.events = [{ ...event }]; });

describe('an event\'s address', () => {
  it('is its type, ages, city and number', () => {
    expect(eventPath(event)).toBe('/events/speed-dating-35-to-50-sydney-34');
    expect(eventPath({ ...event, theme: { name: ' Blondes & Redheads — Valentine’s Café ' }, city: { name: 'Gold Coast' } }))
      .toBe('/events/blondes-and-redheads-valentines-cafe-35-to-50-gold-coast-34');
  });

  it('stays the id for a draft or hidden event', () => {
    expect(eventPath({ ...event, draft: true })).toBe(`/events/${ID}`);
    expect(eventPath({ ...event, visibility: 'NOT_PUBLIC' })).toBe(`/events/${ID}`);
  });

  it('ends with the number that finds it; an id has none', () => {
    expect(eventNumberInSlug('speed-dating-35-to-50-sydney-34')).toBe(34);
    for (const other of [ID, '34', 'speed-dating-sydney', 'a-99999999999', 'a-34x']) expect(eventNumberInSlug(other)).toBeNull();
  });
});

describe('opening an address', () => {
  const open = async (address: string) => { h.asked = address; await toCurrentEventAddress(); return 'stays'; };

  it('stays at the event\'s current address', async () => {
    expect(await open('/events/speed-dating-35-to-50-sydney-34?code=A')).toBe('stays');
  });

  it('sends an old id, or old words, on to it, with what came after', async () => {
    await expect(open(`/events/${ID}`)).rejects.toThrow(/^to \/events\/speed-dating-35-to-50-sydney-34$/);
    await expect(open('/events/speed-dating-25-to-40-perth-34?code=A%26B&x=1&x=2')).rejects.toThrow('to /events/speed-dating-35-to-50-sydney-34?code=A%26B&x=1&x=2');
  });

  it('leaves check-in, the booked page, other pages and unknown events alone', async () => {
    for (const a of [`/events/${ID}/checkin`, `/events/${ID}/booked?session_id=x`, '/events', '/', '/events/gone', '/events/speed-dating-sydney-99']) expect(await open(a)).toBe('stays');
  });

  it('never finds a hidden or draft event by its number, and keeps it at its id', async () => {
    for (const hidden of [{ draft: true }, { visibility: 'NOT_PUBLIC' }]) {
      h.events = [{ ...event, ...hidden }];
      expect(await findEvent('speed-dating-35-to-50-sydney-34')).toBeNull();
      expect(await open(`/events/${ID}`)).toBe('stays');
    }
  });
});
