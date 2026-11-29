/**
 * Imports an email check's results (DeBounce's CSV) into the members:
 *   - Invalid       → marked bounced ("Email check (DeBounce, Nov 2026): Bounce"):
 *                     left out of email blasts, like any bounced address;
 *   - Unknown/Risky → held back from email blasts (Member.emailHeldBack) until a
 *                     blast is sent with "Also send to addresses the email check
 *                     couldn't confirm", or the member uses a link we emailed;
 *   - Safe to Send  → nothing held back.
 * What the check said is kept for the admin's member page (Member.emailCheck).
 * Booking and results emails go to everyone as before: only blasts change.
 *
 * Left alone: admins and franchisees, members already marked bounced (their
 * own bounce reason stays), and addresses no longer on any member. Running it
 * again changes nothing more. See src/lib/emailCheck.ts for why.
 *
 * Usage (on the server, from /var/www/fastmatch.com.au/current; the file is
 * read from standard input, so it can stay in your own home folder):
 *   # 1. Preview: counts, changes nothing.
 *   sudo -u fastmatch -H npm run import-email-check < ~/all-emails-debounce.csv
 *
 *   # 2. Apply.
 *   sudo -u fastmatch -H npm run import-email-check -- --confirm < ~/all-emails-debounce.csv
 *
 * --label "DeBounce, Nov 2026" (the default) names the check in what's saved.
 */

import { readFileSync } from 'fs';
import { prisma } from '../lib/prisma';
import { readCheckResults, actionFor, checkText, bounceReasonFor, type CheckRow } from '../lib/emailCheck';

const chunk = <T,>(list: T[], size: number): T[][] => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

async function main() {
  const args = process.argv.slice(2);
  const confirm = args.includes('--confirm');
  const labelAt = args.indexOf('--label');
  const label = labelAt >= 0 && args[labelAt + 1] ? args[labelAt + 1] : 'DeBounce, Nov 2026';
  const file = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--label');
  const read = readCheckResults(readFileSync(file ?? 0, 'utf8'));
  if (!read) {
    console.error('That doesn\'t look like the check\'s results: no EMAIL and RESULT columns. Pass the file on standard input: … import-email-check < ~/results.csv');
    process.exit(1);
  }
  const { rows, bad } = read;
  console.log(`${confirm ? 'IMPORTING' : 'PREVIEW (nothing will change)'}: ${rows.length.toLocaleString('en-AU')} address(es) in the file${bad ? `, ${bad} line(s) without one left out` : ''}.`);
  const byResult = new Map<string, number>();
  for (const r of rows) byResult.set(r.result, (byResult.get(r.result) ?? 0) + 1);
  console.log('  ' + [...byResult].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toLocaleString('en-AU')}`).join(' · '));

  // The members, found by address (the database ignores capitals, as everywhere).
  const members = new Map<string, { id: string; isAdmin: boolean; isFranchisee: boolean; emailBounced: boolean; emailHeldBack: boolean; emailCheck: string | null }>();
  for (const part of chunk([...new Set(rows.map((r) => r.email))], 1000)) {
    const found = await prisma.member.findMany({
      where: { email: { in: part } },
      select: { id: true, email: true, isAdmin: true, isFranchisee: true, emailBounced: true, emailHeldBack: true, emailCheck: true },
    });
    for (const m of found) members.set(m.email.trim().toLowerCase(), m);
  }

  // What changes, grouped by what's written (one update per group).
  const bounce = new Map<string, string[]>(); // bounce reason → ids
  const hold = new Map<string, string[]>(); // check text → ids
  const safe = new Map<string, string[]>(); // check text → ids
  const tally = { notFound: 0, staff: 0, alreadyBounced: 0, unchanged: 0, unknownResult: 0 };
  const add = (map: Map<string, string[]>, key: string, id: string) => map.set(key, [...(map.get(key) ?? []), id]);

  for (const row of rows as CheckRow[]) {
    const action = actionFor(row.result);
    const m = members.get(row.email);
    if (!action) { tally.unknownResult++; continue; }
    if (!m) { tally.notFound++; continue; }
    if (m.isAdmin || m.isFranchisee) { tally.staff++; continue; }
    if (m.emailBounced) { tally.alreadyBounced++; continue; }
    const text = checkText(row, label);
    if (action === 'bounce') add(bounce, `${bounceReasonFor(row, label)}\u0000${text}`, m.id);
    else if (action === 'hold') { if (m.emailHeldBack && m.emailCheck === text) tally.unchanged++; else add(hold, text, m.id); }
    else if (!m.emailHeldBack && m.emailCheck === text) tally.unchanged++;
    else add(safe, text, m.id);
  }

  const total = (map: Map<string, string[]>) => [...map.values()].reduce((n, ids) => n + ids.length, 0);
  const lines = (map: Map<string, string[]>, show: (key: string) => string) =>
    [...map].sort((a, b) => b[1].length - a[1].length).map(([k, ids]) => `      ${ids.length.toLocaleString('en-AU').padStart(7)}  ${show(k)}`).join('\n');
  console.log(`\n  To mark bounced (left out of email blasts): ${total(bounce).toLocaleString('en-AU')}`);
  if (bounce.size) console.log(lines(bounce, (k) => k.split('\u0000')[0]));
  console.log(`  To hold back from email blasts for now: ${total(hold).toLocaleString('en-AU')}`);
  if (hold.size) console.log(lines(hold, (k) => k));
  console.log(`  Safe to send (nothing held back): ${total(safe).toLocaleString('en-AU')}`);
  console.log(`  Left alone: ${tally.alreadyBounced} already bounced, ${tally.staff} admin or franchisee, ${tally.notFound} no longer on any member, ${tally.unchanged} already up to date${tally.unknownResult ? `, ${tally.unknownResult} with a result this doesn't know` : ''}.`);

  if (!confirm) {
    console.log('\nNothing changed. Run again with --confirm to apply.');
    return;
  }
  let done = 0;
  for (const [key, ids] of bounce) {
    const [bounceReason, emailCheck] = key.split('\u0000');
    for (const part of chunk(ids, 500)) {
      done += (await prisma.member.updateMany({ where: { id: { in: part }, emailBounced: false }, data: { emailBounced: true, bounceReason, emailHeldBack: false, emailCheck } })).count;
    }
  }
  for (const [emailCheck, ids] of hold) {
    for (const part of chunk(ids, 500)) {
      done += (await prisma.member.updateMany({ where: { id: { in: part }, emailBounced: false }, data: { emailHeldBack: true, emailCheck } })).count;
    }
  }
  for (const [emailCheck, ids] of safe) {
    for (const part of chunk(ids, 500)) {
      done += (await prisma.member.updateMany({ where: { id: { in: part } }, data: { emailHeldBack: false, emailCheck } })).count;
    }
  }
  console.log(`\nDone: ${done.toLocaleString('en-AU')} member(s) updated. Email blasts now leave out the bounced and held-back addresses.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
