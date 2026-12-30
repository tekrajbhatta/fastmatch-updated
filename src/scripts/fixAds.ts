/**
 * Puts Gil's saved ads right (src/lib/oldAds.ts). "FREE speed dating events"
 * loses the ended code FMFEBFREE and the "original pioneers" badge. The other
 * five, for events that are hidden, a draft, moved or $49 now, are deleted.
 *
 * Usage (on the server, from /var/www/fastmatch.com.au/current):
 *   # 1. Preview: changes nothing.
 *   sudo -u fastmatch -H npx tsx src/scripts/fixAds.ts
 *
 *   # 2. Do it, all or nothing. Only a backup of the database can bring the
 *   #    deleted ads back.
 *   sudo -u fastmatch -H npx tsx src/scripts/fixAds.ts --confirm
 *
 * Then open the ad in Social Ads: the Ad Maker makes its new small picture.
 *
 * Stops, and changes nothing, if one of the ads was changed since. Safe to
 * run again: what's done already is skipped. Any other ad is left alone, and
 * so are pictures already downloaded or posted.
 */

import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { countOf } from '../lib/plural';
import type { AdDesign } from '../lib/socialAd';
import { AD_TO_FIX, NEW_WORDS, adPlan, adText } from '../lib/oldAds';

const LABELS = { badge: 'Badge', offerText: 'Offer line', code: 'Discount code' } as const;
const shown = (value: string) => adText(value) || '(empty)';
const savedAds = (db: Prisma.TransactionClient) => db.socialAd.findMany({ select: { id: true, name: true, updatedAt: true, design: true }, orderBy: { updatedAt: 'desc' } });

async function main() {
  const args = process.argv.slice(2);
  const confirm = args.includes('--confirm');
  const unknown = args.filter((a) => a !== '--confirm');
  if (unknown.length) throw new Error(`Not an option: ${unknown.join(' ')}. The only one is --confirm`);

  console.log(confirm ? 'PUTTING THE ADS RIGHT\n' : 'PREVIEW (nothing will change)\n');
  const { fix, done, remove, stop } = adPlan(await savedAds(prisma));

  if (fix) {
    const design = fix.design as unknown as AdDesign;
    console.log(`Changes: "${fix.name}"`);
    for (const k of ['badge', 'offerText', 'code'] as const) console.log(`  ${LABELS[k]}: ${shown(design[k])}\n    -> ${shown(NEW_WORDS[k])}`);
  } else if (done) console.log(`Done already: "${AD_TO_FIX.name}"`);
  for (const a of remove) console.log(`Deletes: "${a.name}" (${a.why})`);
  console.log(`\n${countOf(fix ? 1 : 0, 'ad', 'ads')} to change, ${countOf(remove.length, 'ad', 'ads')} to delete.`);

  if (stop.length) {
    console.log(`\nSTOPPED, nothing changed:\n  ${stop.join('\n  ')}`);
    process.exitCode = 1;
    return;
  }
  if (!confirm) {
    console.log('\nNothing changed. Run it again with --confirm to do it.');
    return;
  }

  await prisma.$transaction(async (tx) => {
    // Once more, now that nothing can change in between.
    const now = adPlan(await savedAds(tx));
    if (now.stop.length) throw new Error(`Nothing was changed: ${now.stop.join(', ')}`);
    if (now.fix) {
      const { count } = await tx.socialAd.updateMany({
        where: { id: now.fix.id, updatedAt: now.fix.updatedAt },
        // Without its small picture, the Ad Maker makes a new one when the ad is opened.
        data: { design: { ...(now.fix.design as Prisma.JsonObject), ...NEW_WORDS }, picture: null },
      });
      if (count !== 1) throw new Error('Nothing was changed: the ad was being saved. Try again.');
    }
    await tx.socialAd.deleteMany({ where: { id: { in: now.remove.map((a) => a.id) } } });
  });
  const left = await savedAds(prisma);
  console.log(`\nDone. Social Ads has ${countOf(left.length, 'ad', 'ads')} now:`);
  for (const a of left) console.log(`  "${a.name}"`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
