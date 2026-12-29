/**
 * The test records in the live database, from before the site's first real
 * event: 25 events between 30 August and 12 December 2026, by number, with
 * when each was and how many bookings it has. Everything Reports counted was
 * one of these (the user, 29 Dec 2026). Deleted once, by
 * src/scripts/deleteTestEvents.ts.
 */
export const TEST_EVENTS: Record<number, [startsAt: string, bookings: number]> = {
  1: ['2026-08-30T09:00:00Z', 1],
  2: ['2026-09-16T23:00:00Z', 2],
  3: ['2026-10-02T09:00:00Z', 5],
  4: ['2026-10-09T16:00:00Z', 4],
  5: ['2026-12-02T08:00:00Z', 1],
  6: ['2026-09-08T09:30:00Z', 2],
  7: ['2026-10-08T08:30:00Z', 1],
  8: ['2026-11-08T08:30:00Z', 2],
  10: ['2026-09-15T23:29:00Z', 2],
  11: ['2026-10-10T08:30:00Z', 0],
  13: ['2026-10-08T08:30:00Z', 2],
  14: ['2026-09-15T09:30:00Z', 2],
  15: ['2026-10-09T17:00:00Z', 2],
  16: ['2026-10-09T19:30:00Z', 2],
  17: ['2026-10-04T11:16:00Z', 5],
  20: ['2026-10-04T11:16:00Z', 1],
  21: ['2026-10-01T09:30:00Z', 9],
  22: ['2026-10-03T22:00:00Z', 8],
  29: ['2026-10-10T15:00:00Z', 1],
  30: ['2026-11-04T06:00:00Z', 10],
  31: ['2026-12-12T05:30:00Z', 1],
  33: ['2026-11-28T00:00:00Z', 1],
  39: ['2026-11-11T01:00:00Z', 9],
  43: ['2026-11-17T08:00:00Z', 11],
  44: ['2026-11-22T08:00:00Z', 3],
};

/** Member Feedback's four messages, all of random letters. */
export const TEST_FEEDBACK = ['cmuuuxd7r0006y5x3gy82fpcb', 'cmuuvur77000ay5x3mdz6d8gr', 'cmvevmw2o0008psuy9h2b6z89', 'cmw1q2nba000jpsuylwc4q0r0'];

/** An event type made for testing. */
export const TEST_EVENT_TYPE = 'testtest';

/** The three live payments among them were $1 each, on event 44, to see that live payments work. */
const TEST_PAYMENT = 1;

export interface FoundEvent { number: number; startsAt: Date; bookings: { paidAmount: unknown; stripePaymentIntentId: string | null }[] }

/** Why these events mustn't be deleted after all: anything that isn't as it was when they were looked through. Empty when all is well. */
export function reasonsToStop(found: FoundEvent[], now: Date): string[] {
  return found.flatMap((e) => {
    const listed = TEST_EVENTS[e.number];
    if (!listed) return [`#${e.number} isn't one of the test events`];
    const [startsAt, bookings] = listed;
    return [
      ...(e.startsAt.getTime() !== Date.parse(startsAt) ? [`#${e.number} has another date now`] : []),
      ...(e.startsAt >= now ? [`#${e.number} hasn't happened yet`] : []),
      ...(e.bookings.length !== bookings ? [`#${e.number} has ${e.bookings.length} bookings, not ${bookings}`] : []),
      ...(e.bookings.some((b) => b.stripePaymentIntentId?.startsWith('cs_live_') && Number(b.paidAmount) !== TEST_PAYMENT) ? [`#${e.number} has a live card payment that isn't one of the $1 tests`] : []),
    ];
  });
}
