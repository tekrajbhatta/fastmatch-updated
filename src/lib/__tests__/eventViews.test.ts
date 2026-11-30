import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { isPrefetch } from '@/lib/eventViews';
import { whenShown } from '@/lib/pageShown';

/**
 * Event pages viewed while logged in (Gil, Dec 2026, batch 2): one row per
 * member and event, counted only for real page opens, never for prefetches,
 * Gil or franchisees.
 */

const h = vi.hoisted(() => ({
  session: null as any,
  events: new Set<string>(),
  sql: [] as { text: string; values: unknown[] }[],
  sessionLookups: 0,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    $executeRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => { h.sql.push({ text: strings.join('?'), values }); return 1; }),
    event: { findUnique: vi.fn(async ({ where }: any) => (h.events.has(where.id) ? { id: where.id } : null)) },
  },
}));
vi.mock('@/lib/auth', async (orig) => ({
  ...(await orig<typeof import('@/lib/auth')>()),
  getSessionMember: vi.fn(async () => { h.sessionLookups++; return h.session; }),
}));

const member = (over: Record<string, unknown> = {}) => ({ id: 'm1', isAdmin: false, isFranchisee: false, ...over });
const view = async (eventId: string, headers: Record<string, string> = {}) => {
  const { POST } = await import('@/app/api/events/[eventId]/view/route');
  const res = await POST(new NextRequest(`https://fastmatch.test/api/events/${eventId}/view`, { method: 'POST', headers }), { params: Promise.resolve({ eventId }) });
  return (await res.json()).recorded as boolean;
};

beforeEach(() => {
  h.session = null;
  h.events = new Set(['e1', 'e2']);
  h.sql = [];
  h.sessionLookups = 0;
});

describe('what counts as a prefetch', () => {
  it('Next\'s own prefetch and the browser\'s (prefetch, prerender, preview)', () => {
    expect(isPrefetch(new Headers({ 'Next-Router-Prefetch': '1' }))).toBe(true);
    expect(isPrefetch(new Headers({ 'Sec-Purpose': 'prefetch' }))).toBe(true);
    expect(isPrefetch(new Headers({ 'Sec-Purpose': 'prefetch;prerender' }))).toBe(true);
    expect(isPrefetch(new Headers({ Purpose: 'prefetch' }))).toBe(true);
    expect(isPrefetch(new Headers({ 'X-Moz': 'prefetch' }))).toBe(true);
    expect(isPrefetch(new Headers({ 'X-Purpose': 'preview' }))).toBe(true);
  });

  it('not an ordinary request', () => {
    expect(isPrefetch(new Headers())).toBe(false);
    expect(isPrefetch(new Headers({ 'Content-Type': 'application/json', Accept: '*/*' }))).toBe(false);
  });
});

describe('counting a view', () => {
  it('a logged-in member opening an event page: one row made, then only the last time and the count change', async () => {
    h.session = member();
    expect(await view('e1')).toBe(true);
    expect(await view('e1')).toBe(true);
    expect(h.sql).toHaveLength(2);
    for (const { text, values } of h.sql) {
      // One statement that makes the row or adds to it: never a second row for the same member and event.
      expect(text).toMatch(/INSERT INTO `EventView`[\s\S]*ON DUPLICATE KEY UPDATE `lastViewedAt` = \?, `viewCount` = `viewCount` \+ 1/);
      expect(values.slice(0, 2)).toEqual(['m1', 'e1']);
      // The times from here (UTC), not the database's clock.
      expect(values.slice(2)).toEqual([expect.any(Date), expect.any(Date), expect.any(Date)]);
    }
  });

  it('a prefetch never counts, and isn\'t even looked at', async () => {
    h.session = member();
    const prefetches: Record<string, string>[] = [{ 'Next-Router-Prefetch': '1' }, { 'Sec-Purpose': 'prefetch' }, { Purpose: 'prefetch' }];
    for (const headers of prefetches) {
      expect(await view('e1', headers)).toBe(false);
    }
    expect(h.sql).toHaveLength(0);
    expect(h.sessionLookups).toBe(0);
  });

  it('not when logged out, nor for Gil or a franchisee', async () => {
    for (const session of [null, member({ isAdmin: true }), member({ isFranchisee: true })]) {
      h.session = session;
      expect(await view('e1')).toBe(false);
    }
    expect(h.sql).toHaveLength(0);
  });

  it('not for an event that doesn\'t exist', async () => {
    h.session = member();
    expect(await view('no-such-event')).toBe(false);
    expect(await view('x'.repeat(500))).toBe(false);
    expect(h.sql).toHaveLength(0);
  });
});

describe('a page opened ahead of time (Chrome\'s prerendering)', () => {
  const fakeDocument = (prerendering: boolean) => {
    const listeners: (() => void)[] = [];
    return {
      prerendering,
      addEventListener: (type: string, fn: () => void) => { if (type === 'prerenderingchange') listeners.push(fn); },
      show: () => listeners.forEach((fn) => fn()),
    };
  };

  it('counts only once it\'s really shown', () => {
    const doc = fakeDocument(true);
    const counted = vi.fn();
    whenShown(doc as any, counted);
    expect(counted).not.toHaveBeenCalled();
    doc.show();
    expect(counted).toHaveBeenCalledTimes(1);
  });

  it('an ordinary page counts straight away', () => {
    const counted = vi.fn();
    whenShown(fakeDocument(false) as any, counted);
    expect(counted).toHaveBeenCalledTimes(1);
  });
});
