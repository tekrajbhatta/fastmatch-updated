import { describe, it, expect } from 'vitest';
import { TEST_EVENTS, TEST_FEEDBACK, reasonsToStop, type FoundEvent } from '@/lib/testRecords';
import { EVENTS } from '@/lib/launchTexts';

/** What the clean-up of 30 Dec 2026 may delete, and when it must stop. */
describe('the test records', () => {
  const now = new Date('2026-12-30T00:00:00Z');
  const found = (number: number, over: Partial<FoundEvent> = {}): FoundEvent => ({
    number, startsAt: new Date(TEST_EVENTS[number]?.[0] ?? '2026-10-01T09:00:00Z'),
    bookings: Array.from({ length: TEST_EVENTS[number]?.[1] ?? 0 }, () => ({ paidAmount: '49.00', stripePaymentIntentId: 'cs_test_1' })), ...over,
  });
  const numbers = Object.keys(TEST_EVENTS).map(Number);

  it('are 25 past events with 87 bookings, and none of the coming ones', () => {
    expect(numbers).toHaveLength(25);
    expect(Object.values(TEST_EVENTS).reduce((n, [, bookings]) => n + bookings, 0)).toBe(87);
    for (const [startsAt] of Object.values(TEST_EVENTS)) expect(Date.parse(startsAt)).toBeLessThan(Date.parse('2026-12-29T00:00:00Z'));
    // The seven listed ones, and Gil's drafts and hidden ones.
    for (const n of [...EVENTS.map((e) => e.number), 47, 50, 51, 53]) expect(numbers).not.toContain(n);
    expect(new Set(TEST_FEEDBACK).size).toBe(4);
  });

  it('can go when they are as they were', () => {
    expect(reasonsToStop(numbers.map((n) => found(n)), now)).toEqual([]);
    expect(reasonsToStop([], now)).toEqual([]);
    const live = { paidAmount: '1.00', stripePaymentIntentId: 'cs_live_1' };
    expect(reasonsToStop([found(44, { bookings: [live, live, live] })], now)).toEqual([]);
  });

  it('stay, all of them, when one isn\'t', () => {
    expect(reasonsToStop([found(1), found(37)], now)).toEqual(["#37 isn't one of the test events"]);
    expect(reasonsToStop([found(1, { startsAt: new Date('2027-02-02T08:00:00Z') })], now)).toEqual(['#1 has another date now', "#1 hasn't happened yet"]);
    expect(reasonsToStop([found(3, { bookings: [] })], now)).toEqual(['#3 has 0 bookings, not 5']);
    expect(reasonsToStop([found(1, { bookings: [{ paidAmount: '39.00', stripePaymentIntentId: 'cs_live_2' }] })], now)).toEqual(["#1 has a live card payment that isn't one of the $1 tests"]);
  });
});
