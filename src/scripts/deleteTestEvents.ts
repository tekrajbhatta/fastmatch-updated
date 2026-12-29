/**
 * Clears out the test records behind Reports (src/lib/testRecords.ts): the 25
 * test events of 2026 with their bookings, choices and matches, the series
 * they were made in, the four test messages in Member Feedback, and the event
 * type "testtest". Then counts how often each discount code was used again.
 *
 * Kept: every member's account, every other event with its bookings, the
 * venues, the other event types, the codes, the blasts and the ads. Nobody is
 * emailed, and nothing happens in Stripe (the test payments stay listed there).
 *
 * Usage (on the server, from /var/www/fastmatch.com.au/current):
 *   # 1. Preview: lists what would go and what stays, changes nothing.
 *   sudo -u fastmatch -H npx tsx src/scripts/deleteTestEvents.ts
 *
 *   # 2. Delete, all or nothing. Take a backup of the database first: only
 *   #    that can bring them back.
 *   sudo -u fastmatch -H npx tsx src/scripts/deleteTestEvents.ts --confirm
 *
 * Stops, and changes nothing, if one of the events isn't as it was on
 * 29 December. Safe to run again: what's gone already is skipped.
 */

import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { countOf } from '../lib/plural';
import { eventLabel } from '../lib/eventLabel';
import { formatPrice } from '../lib/price';
import { TEST_EVENTS, TEST_EVENT_TYPE, TEST_FEEDBACK, reasonsToStop } from '../lib/testRecords';

const day = (d: Date) => d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' });

const testEvents = (db: Prisma.TransactionClient) =>
  db.event.findMany({
    where: { number: { in: Object.keys(TEST_EVENTS).map(Number) } },
    include: { theme: true, bookings: { select: { paidAmount: true, stripePaymentIntentId: true } }, _count: { select: { ratings: true, matches: true } } },
    orderBy: { startsAt: 'asc' },
  });

/** Every booking that stays, exactly as it is: compared before and after. */
const keptBookings = (db: Prisma.TransactionClient) =>
  db.booking.findMany({ where: { event: { number: { notIn: Object.keys(TEST_EVENTS).map(Number) } } }, orderBy: { id: 'asc' } });

async function main() {
  const args = process.argv.slice(2);
  const confirm = args.includes('--confirm');
  const unknown = args.filter((a) => a !== '--confirm');
  if (unknown.length) throw new Error(`Not an option: ${unknown.join(' ')}. The only one is --confirm`);

  console.log(confirm ? 'DELETING THE TEST RECORDS\n' : 'PREVIEW (nothing will change)\n');
  const events = await testEvents(prisma);
  const feedback = await prisma.feedback.findMany({ where: { id: { in: TEST_FEEDBACK } } });
  const type = await prisma.eventTheme.findUnique({ where: { name: TEST_EVENT_TYPE } });

  console.log('Goes:');
  for (const e of events) console.log(`  #${e.number} ${day(e.startsAt)}, ${eventLabel(e)}: ${countOf(e.bookings.length, 'booking', 'bookings')}, ${countOf(e._count.ratings, 'choice', 'choices')}, ${countOf(e._count.matches, 'match', 'matches')}`);
  const sum = (f: (e: (typeof events)[number]) => number) => events.reduce((n, e) => n + f(e), 0);
  console.log(`  In all: ${countOf(events.length, 'event', 'events')}, ${countOf(sum((e) => e.bookings.length), 'booking', 'bookings')}, ${countOf(sum((e) => e._count.ratings), 'choice', 'choices')}, ${countOf(sum((e) => e._count.matches), 'match', 'matches')}`);
  for (const f of feedback) console.log(`  Member Feedback, ${day(f.createdAt)}: "${f.message}"`);
  if (type) console.log(`  Event type "${type.name}"`);

  const stop = reasonsToStop(events, new Date());
  if (stop.length) {
    console.log(`\nSTOPPED, nothing changed:\n  ${stop.join('\n  ')}`);
    process.exitCode = 1;
    return;
  }

  if (confirm && (events.length || feedback.length || type)) {
    await prisma.$transaction(async (tx) => {
      // Once more, now that nothing can change in between.
      const now = await testEvents(tx);
      const problems = reasonsToStop(now, new Date());
      if (problems.length) throw new Error(`Nothing was deleted: ${problems.join(', ')}`);
      const before = JSON.stringify(await keptBookings(tx));
      const inThese = { eventId: { in: now.map((e) => e.id) } };
      const series = [...new Set(now.flatMap((e) => e.seriesId ?? []))];

      await tx.rating.deleteMany({ where: inThese });
      await tx.match.deleteMany({ where: inThese });
      await tx.booking.deleteMany({ where: inThese });
      await tx.feedback.deleteMany({ where: { id: { in: TEST_FEEDBACK } } });
      await tx.event.deleteMany({ where: { id: inThese.eventId } });
      await tx.eventSeries.deleteMany({ where: { id: { in: series }, events: { none: {} } } });
      await tx.eventTheme.deleteMany({ where: { name: TEST_EVENT_TYPE, events: { none: {} } } });
      // As a booking counts it: once, when it's first confirmed.
      for (const c of await tx.discountCode.findMany({ include: { _count: { select: { bookings: { where: { confirmedAt: { not: null } } } } } } })) {
        if (c.usedCount !== c._count.bookings) await tx.discountCode.update({ where: { id: c.id }, data: { usedCount: c._count.bookings } });
      }
      if (JSON.stringify(await keptBookings(tx)) !== before) throw new Error('Another booking would have changed. Nothing was deleted.');
    }, { timeout: 60_000 });
    console.log('\nDone: all of that is deleted.');
  }

  const kept = await prisma.event.findMany({
    where: { number: { notIn: Object.keys(TEST_EVENTS).map(Number) } },
    include: { theme: true, bookings: { orderBy: { createdAt: 'asc' } } },
    orderBy: { startsAt: 'asc' },
  });
  const codes = await prisma.discountCode.findMany({ where: { usedCount: { gt: 0 } }, orderBy: { code: 'asc' } });
  console.log(`\nStays: ${countOf(await prisma.member.count(), 'member', 'members')}, and ${countOf(kept.length, 'event', 'events')}:`);
  for (const e of kept) {
    const hidden = e.draft ? ' (a draft)' : e.visibility !== 'PUBLIC' ? ' (hidden)' : '';
    const paid = e.bookings.map((b) => `${formatPrice(Number(b.paidAmount))} paid on ${day(b.confirmedAt ?? b.createdAt)}${b.stripePaymentIntentId?.startsWith('cs_live_') ? ' by card' : ''}`);
    console.log(`  #${e.number} ${day(e.startsAt)}, ${eventLabel(e)}${hidden}: ${paid.length ? `${countOf(paid.length, 'booking', 'bookings')}, ${paid.join(', ')}` : 'no bookings'}`);
  }
  console.log(`Discount codes used: ${codes.map((c) => `${c.code} ${countOf(c.usedCount, 'time', 'times')}`).join(', ') || 'none'}`);
  if (!confirm) console.log('\nNothing changed. Take a backup, then run it again with --confirm to delete.');
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
