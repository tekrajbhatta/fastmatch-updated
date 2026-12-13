/**
 * Clears "held back" for members whose address a blast email has since
 * reached without bouncing (src/lib/clearHeldBack.ts), so blasts include
 * them without ticking "Also send to addresses the email check couldn't
 * confirm". Their email check result (emailCheck) is kept as it was.
 *
 * Written for 12 Dec 2026: the Sydney sends of 9-10 Dec went to the held-back
 * group; about two-thirds bounced (now marked bounced) and the rest were
 * delivered. This clears the flag for those delivered.
 *
 * Usage (on the server, from /var/www/fastmatch.com.au/current):
 *   # 1. Preview: counts only, changes nothing.
 *   sudo -u fastmatch -H npm run clear-held-back-delivered
 *
 *   # 2. Clear them.
 *   sudo -u fastmatch -H npm run clear-held-back-delivered -- --confirm
 *
 * Safe to run again: members already cleared no longer match.
 */

import { prisma } from '../lib/prisma';
import { heldBackDeliveredWhere } from '../lib/clearHeldBack';

async function main() {
  const confirm = process.argv.slice(2).includes('--confirm');
  console.log(confirm ? 'CLEARING' : 'PREVIEW (nothing will change)');

  const [heldBack, members, cities] = await Promise.all([
    prisma.member.count({ where: { emailHeldBack: true } }),
    prisma.member.findMany({ where: heldBackDeliveredWhere(), select: { id: true, cityId: true } }),
    prisma.city.findMany({ select: { id: true, name: true } }),
  ]);
  const cityName = new Map(cities.map((c) => [c.id, c.name]));
  const byCity = new Map<string, number>();
  for (const m of members) {
    const c = (m.cityId && cityName.get(m.cityId)) || 'no city';
    byCity.set(c, (byCity.get(c) ?? 0) + 1);
  }

  console.log(`\n${heldBack} member(s) held back; a blast email has since reached ${members.length} of them without bouncing.`);
  console.log(`By city: ${[...byCity].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(', ') || 'none'}`);

  if (members.length === 0) return;
  if (confirm) {
    const done = await prisma.member.updateMany({
      where: { id: { in: members.map((m) => m.id) }, emailHeldBack: true, emailBounced: false },
      data: { emailHeldBack: false },
    });
    console.log(`\nDone: ${done.count} no longer held back. Blasts include them without the tick box.`);
  } else {
    console.log('\nNothing changed. Run again with --confirm to clear them.');
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
