/**
 * Puts Gil's relaunch ads and blasts right (src/lib/relaunchWords.ts): the
 * five deleted ads come back with their events' details as they are now, the
 * ad about the three free events spells FastMatch right and has dates people
 * can read, and the three "We're back!!" blasts lose the old claim, the link
 * to google.com and the ended code FMDCFREE.
 *
 * Usage (on the server, from /var/www/fastmatch.com.au/current):
 *   # 1. Preview: changes nothing.
 *   sudo -u fastmatch -H npx tsx src/scripts/relaunchWords.ts
 *
 *   # 2. Do it, all or nothing.
 *   sudo -u fastmatch -H npx tsx src/scripts/relaunchWords.ts --confirm
 *
 * Then open each ad once in Social Ads: the Ad Maker makes its small picture.
 *
 * Nothing is sent and no event changes. Stops, and changes nothing, if a
 * blast is being sent, says something this doesn't know, or an event is gone.
 * Safe to run again: what's done already is skipped.
 */

import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { countOf } from '../lib/plural';
import { formatPrice } from '../lib/price';
import type { AdDesign } from '../lib/socialAd';
import { ADS_BACK, BLASTS, FREE_EVENTS_AD, adText, blastPutRight, relaunchAd, freeEventsAdRight } from '../lib/relaunchWords';

async function plan(db: Prisma.TransactionClient) {
  const stop: string[] = [];

  const saved = await db.socialAd.findMany({ where: { id: { in: [FREE_EVENTS_AD, ...ADS_BACK.map((a) => a.id)] } }, select: { id: true, design: true, createdById: true, updatedAt: true } });
  const events = await db.event.findMany({ where: { number: { in: ADS_BACK.map((a) => a.event) } }, include: { theme: true, venue: true, city: true } });
  const freeAd = saved.find((a) => a.id === FREE_EVENTS_AD);
  const freeDesign = freeAd ? freeEventsAdRight(freeAd.design as unknown as AdDesign) : null;
  const ads = ADS_BACK.filter((a) => !saved.some((s) => s.id === a.id)).flatMap((a) => {
    const event = events.find((e) => e.number === a.event);
    if (!event || event.status === 'CANCELLED' || event.startsAt < new Date()) {
      stop.push(`event #${a.event}, for the ad "${a.was}", is gone, cancelled or over`);
      return [];
    }
    return [{ ...a, event, ad: relaunchAd(event) }];
  });

  const found = await db.campaign.findMany({ where: { id: { in: BLASTS.map((b) => b.id) } }, select: { id: true, title: true, heading: true, freeText: true, updatedAt: true, sends: { where: { status: { in: ['PENDING', 'SENDING', 'PAUSED'] } }, select: { id: true } } } });
  const blasts = BLASTS.map((known) => {
    const blast = found.find((b) => b.id === known.id);
    if (!blast) return { title: known.title, id: known.id, updatedAt: null, right: null, gone: true };
    const right = blastPutRight(blast);
    if (right && blast.sends.length) stop.push(`the blast "${blast.title}" is being sent, or paused`);
    if (right?.left) stop.push(`the blast "${blast.title}" says something else now`);
    return { title: blast.title, id: blast.id, updatedAt: blast.updatedAt, right, gone: false };
  });
  return { stop, freeAd, freeDesign, ads, blasts };
}

async function main() {
  const args = process.argv.slice(2);
  const confirm = args.includes('--confirm');
  const unknown = args.filter((a) => a !== '--confirm');
  if (unknown.length) throw new Error(`Not an option: ${unknown.join(' ')}. The only one is --confirm`);

  console.log(confirm ? 'PUTTING THE ADS AND BLASTS RIGHT\n' : 'PREVIEW (nothing will change)\n');
  const now = await plan(prisma);

  console.log('ADS');
  if (now.freeDesign) console.log('  Changes: "FREE speed dating events"\n    "Fastmatch way" -> "FastMatch way"\n    the blank lines are gone, so its dates are bigger on Facebook and Instagram');
  else console.log(`  ${now.freeAd ? 'Done already' : 'Not there'}: "FREE speed dating events"`);
  for (const { was, event, ad } of now.ads) {
    const hidden = event.draft ? ', a draft' : event.visibility !== 'PUBLIC' ? ', hidden' : '';
    console.log(`  Comes back: "${ad.name}" (it was "${was}")`);
    console.log(`    For event #${event.number}, ${formatPrice(Number(event.cost))}${hidden}: the ad ${ad.free ? 'says it’s free' : 'doesn’t say it’s free'}`);
    for (const k of ['head', 'venue', 'sub', 'offerText'] as const) console.log(`    ${adText(ad.design[k])}`);
  }
  const back = ADS_BACK.length - now.ads.length - now.stop.filter((s) => s.startsWith('event #')).length;
  if (back) console.log(`  There already: ${countOf(back, 'ad', 'ads')}`);

  console.log('\nBLASTS');
  for (const b of now.blasts) {
    console.log(`  ${b.gone ? 'Not there' : b.right ? 'Changes' : 'Done already'}: "${b.title}"`);
    for (const c of b.right?.changes ?? []) console.log(`    ${c}`);
  }
  const todo = now.blasts.filter((b) => b.right);
  console.log(`\n${countOf(now.freeDesign ? 1 : 0, 'ad', 'ads')} to change, ${countOf(now.ads.length, 'ad', 'ads')} to bring back, ${countOf(todo.length, 'blast', 'blasts')} to change.`);

  if (now.stop.length) {
    console.log(`\nSTOPPED, nothing changed:\n  ${now.stop.join('\n  ')}`);
    process.exitCode = 1;
    return;
  }
  if (!confirm) {
    console.log('\nNothing changed. Run it again with --confirm to do it.');
    return;
  }

  await prisma.$transaction(async (tx) => {
    // Once more, now that nothing can change in between.
    const again = await plan(tx);
    if (again.stop.length) throw new Error(`Nothing was changed: ${again.stop.join(', ')}`);
    const one = ({ count }: { count: number }) => {
      if (count !== 1) throw new Error('Nothing was changed: an ad or a blast was being saved. Try again.');
    };
    // Without its small picture, the Ad Maker makes a new one when an ad is opened.
    if (again.freeAd && again.freeDesign) one(await tx.socialAd.updateMany({ where: { id: again.freeAd.id, updatedAt: again.freeAd.updatedAt }, data: { design: again.freeDesign, picture: null } }));
    for (const { id, event, ad } of again.ads) {
      // Made by the same person as the ad that stayed, as before.
      await tx.socialAd.create({ data: { id, name: ad.name, design: ad.design, eventId: event.id, createdById: again.freeAd?.createdById ?? null } });
    }
    for (const b of again.blasts) if (b.right && b.updatedAt) one(await tx.campaign.updateMany({ where: { id: b.id, updatedAt: b.updatedAt }, data: b.right.words }));
  });
  console.log('\nDone. Open each ad once in Social Ads, for its small picture.');
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
