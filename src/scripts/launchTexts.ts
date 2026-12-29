/**
 * Puts the words of the redesign that live in the database in place
 * (src/lib/launchTexts.ts): Google's wording, the two venues' names, addresses
 * and descriptions, the event types' names and the seven listed events'
 * descriptions. Only words: no event's date, time, venue, ages, price or
 * photo changes, none is added or removed, and nobody is emailed.
 *
 * Usage (on the server, from /var/www/fastmatch.com.au/current, once the
 * redesign is deployed):
 *   # 1. Preview: shows every change, makes none.
 *   sudo -u fastmatch -H npx tsx src/scripts/launchTexts.ts
 *
 *   # 2. Make them, all or none.
 *   sudo -u fastmatch -H npx tsx src/scripts/launchTexts.ts --confirm
 *
 *   # Put the old words back: preview, then with --confirm.
 *   sudo -u fastmatch -H npx tsx src/scripts/launchTexts.ts --undo
 *
 * Someone may have edited a box since the copy of 29 December: then nothing
 * is changed. Add --skip-changed to leave those boxes as they are and do the
 * rest. Safe to run again: what's done already is skipped.
 */

import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { EVENTS, textChanges, type TextChange } from '../lib/launchTexts';
import { eventPath } from '../lib/eventUrl';
import { publicUpcomingWhere } from '../lib/eventAvailability';
import { autoEventSeo, withFallback } from '../lib/seo';

const OPTIONS = ['--confirm', '--undo', '--skip-changed'];
const KEY = { pageSeo: 'pageKey', event: 'number', eventTheme: 'id', venue: 'id' } as const;

type Db = Prisma.TransactionClient;
// One row by its key, whichever table: they're only read and written by the field names in launchTexts.ts.
const table = (db: Db, c: TextChange) => db[c.table] as unknown as {
  findUnique(q: object): Promise<Record<string, unknown> | null>;
  update(q: object): Promise<unknown>;
};
const where = (c: TextChange) => ({ where: { [KEY[c.table]]: c.key } });

async function stateOf(db: Db, c: TextChange): Promise<'to do' | 'done' | 'changed'> {
  const row = await table(db, c).findUnique(where(c));
  if (!row) return 'changed';
  return row[c.field] === c.to ? 'done' : row[c.field] === c.from ? 'to do' : 'changed';
}

/** The events whose date, venue, ages, price or type isn't what their new description was written for. */
async function movedEvents(): Promise<Set<string | number>> {
  const rows = await prisma.event.findMany({ where: { number: { in: EVENTS.map((e) => e.number) } } });
  const same = ({ number, facts }: (typeof EVENTS)[number]) => {
    const now = rows.find((r) => r.number === number);
    return !!now && Object.entries({ ...now, startsAt: now.startsAt.toISOString(), cost: Number(now.cost) }).every(([k, v]) => !(k in facts) || facts[k as keyof typeof facts] === v);
  };
  return new Set(EVENTS.filter((e) => !same(e)).map((e) => e.number));
}

const show = (text: string | null, max = 90) => (text === null ? '(empty)' : text.length > max ? `${text.slice(0, max).replace(/\s+/g, ' ')}...` : text.replace(/\s+/g, ' '));

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter((a) => !OPTIONS.includes(a));
  if (unknown.length) throw new Error(`Not an option: ${unknown.join(' ')}. Options: ${OPTIONS.join(' ')}`);
  const [confirm, undo, skip] = OPTIONS.map((o) => args.includes(o));

  console.log(`${confirm ? (undo ? 'PUTTING THE OLD WORDS BACK' : 'CHANGING THE WORDS') : `PREVIEW${undo ? ' of putting the old words back' : ''} (nothing will change)`}\n`);
  const changes = textChanges().map((c) => (undo ? { ...c, from: c.to, to: c.from } : c));
  const moved = undo ? new Set() : await movedEvents();

  const todo: TextChange[] = [];
  const count = { 'to do': 0, done: 0, changed: 0 };
  let label = '';
  for (const c of changes) {
    let state = await stateOf(prisma, c);
    if (state === 'to do' && c.table === 'event' && c.field === 'description' && moved.has(c.key)) state = 'changed';
    count[state]++;
    if (state === 'done') continue;
    if (c.label !== label) console.log((label = c.label));
    if (state === 'changed') {
      const why = moved.has(c.key) && c.field === 'description' ? "the event's date, venue, ages, price or type has changed" : 'it says something else now';
      console.log(`  ${c.field}: LEFT ALONE, ${why} (in the copy of 29 December: "${show(c.from)}")`);
      continue;
    }
    todo.push(c);
    console.log(c.to === null ? `  ${c.field}: emptied (${show(c.from)})` : `  ${c.field}: ${show(c.from)}\n    -> ${c.to.replace(/\n\n/g, '\n       ')}`);
  }
  console.log(`\n${count['to do']} to change, ${count.done} done already, ${count.changed} changed by someone since.`);

  if (count.changed && !skip) {
    console.log('\nNothing changed. Look at the ones marked LEFT ALONE. To leave them as they are and do the rest, add --skip-changed.');
    if (confirm) process.exitCode = 1;
    return;
  }
  if (!confirm) {
    console.log('\nNothing changed. Run it again with --confirm to do it.');
    return;
  }

  const listed = () => prisma.event.findMany({ where: publicUpcomingWhere(), include: { theme: true, city: true, venue: true }, orderBy: { startsAt: 'asc' } });
  const before = await listed();
  await prisma.$transaction(async (tx) => {
    for (const c of todo) {
      if ((await stateOf(tx, c)) !== 'to do') throw new Error(`${c.label}, ${c.field}: changed just now by someone else. Nothing was changed.`);
      await table(tx, c).update({ ...where(c), data: { [c.field]: c.to } });
    }
  }, { timeout: 60_000 });

  const after = await listed();
  console.log(`\nDone: ${todo.length} changed. Upcoming Events lists ${after.length} events (${before.length} before). For Google:`);
  for (const e of after) {
    const seo = withFallback(e, autoEventSeo(e));
    const path = eventPath(e);
    const was = before.find((b) => b.id === e.id);
    console.log(`\n  ${seo.metaTitle}\n  ${seo.metaDescription}\n  ${path}${was && eventPath(was) !== path ? `  (was ${eventPath(was)})` : ''}`);
  }
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
