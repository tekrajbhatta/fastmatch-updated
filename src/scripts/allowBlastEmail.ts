/**
 * Lets blasts email members whose contact method is "Do not contact" or
 * "SMS only" (Gil's decision, 6 Dec 2026; see src/lib/allowBlastEmail.ts).
 * Members with event news and offers off (unsubscribed) are never changed.
 *
 * Changes only the contact method. A member held back after the email check
 * still needs the Send tab's "Also send to addresses the email check couldn't
 * confirm" ticked, and a bounced address still gets no blast.
 *
 * Usage (on the server, from /var/www/fastmatch.com.au/current):
 *   # 1. Preview: counts only, changes nothing.
 *   sudo -u fastmatch -H npm run allow-blast-email
 *
 *   # 2. Change them (both groups, or one with --only=do-not-contact / --only=sms-only).
 *   sudo -u fastmatch -H npm run allow-blast-email -- --confirm
 *
 * Safe to run again: members already changed no longer match.
 */

import { prisma } from '../lib/prisma';
import { ALLOW_EMAIL_GROUPS, allowEmailGroups, allowEmailWhere } from '../lib/allowBlastEmail';

async function main() {
  const args = process.argv.slice(2);
  const confirm = args.includes('--confirm');
  const groups = allowEmailGroups(args);
  if (!groups) {
    console.error('Use --only=do-not-contact or --only=sms-only (or neither, for both).');
    process.exit(1);
  }
  console.log(confirm ? 'CHANGING' : 'PREVIEW (nothing will change)');

  const cityName = new Map((await prisma.city.findMany({ select: { id: true, name: true } })).map((c) => [c.id, c.name]));

  for (const group of groups) {
    const { from, label } = ALLOW_EMAIL_GROUPS[group];
    const members = await prisma.member.findMany({
      where: allowEmailWhere(group),
      select: { cityId: true, emailVerified: true, emailBounced: true, emailHeldBack: true },
    });
    const usable = members.filter((m) => m.emailVerified && !m.emailBounced);
    const now = usable.filter((m) => !m.emailHeldBack).length;
    const leftAlone = await prisma.member.count({ where: { contactMethod: from, NOT: allowEmailWhere(group) } });

    console.log(`\n${label}: ${members.length} member(s)`);
    console.log(`  emailed by the next blast that picks them:     ${now}`);
    console.log(`  held back (only with "Also send to addresses the email check couldn't confirm"): ${usable.length - now}`);
    console.log(`  address bounced or unconfirmed (still no email): ${members.length - usable.length}`);
    console.log(`  left alone: ${leftAlone} (offers off, never signed up, or staff)`);
    const byCity = new Map<string, number>();
    for (const m of usable) {
      const c = (m.cityId && cityName.get(m.cityId)) || 'no city';
      byCity.set(c, (byCity.get(c) ?? 0) + 1);
    }
    console.log(`  reachable by city: ${[...byCity].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(', ') || 'none'}`);

    if (confirm && members.length) {
      const done = await prisma.member.updateMany({ where: allowEmailWhere(group), data: { contactMethod: ALLOW_EMAIL_GROUPS[group].to } });
      console.log(`  Done: ${done.count} changed.`);
    }
  }
  if (!confirm) console.log('\nNothing changed. Run again with --confirm to change them.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
