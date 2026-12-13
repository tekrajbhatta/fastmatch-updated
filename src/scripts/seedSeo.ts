/**
 * Fills in the first SEO wording (Dec 2026, src/lib/seo.ts): the public
 * pages' (edited in /admin/seo) and every event's (the "SEO" section of its
 * edit form), made from its type, ages, city, venue and date.
 *
 * Only blank fields are filled, so wording already typed in the admin is
 * never replaced, and it's safe to run again. An event's filled-in wording
 * follows it when its date or venue is edited (autoSeoUpdates).
 *
 * Usage (on the server, from /var/www/fastmatch.com.au/current):
 *   # 1. Preview: lists what would be filled in, changes nothing.
 *   sudo -u fastmatch -H npm run seed-seo
 *
 *   # 2. Fill them in.
 *   sudo -u fastmatch -H npm run seed-seo -- --confirm
 */

import { prisma } from '../lib/prisma';
import { PAGE_KEYS, PAGE_SEO, SEO_FIELDS, autoEventSeo, type SeoFields } from '../lib/seo';

/** `wording` for the fields `saved` leaves blank. */
function blanks(saved: Partial<SeoFields> | null, wording: { [K in keyof SeoFields]: string }): Partial<SeoFields> {
  return Object.fromEntries(SEO_FIELDS.filter((f) => !saved?.[f]?.trim()).map((f) => [f, wording[f]]));
}

async function main() {
  const confirm = process.argv.slice(2).includes('--confirm');
  console.log(confirm ? 'FILLING IN' : 'PREVIEW (nothing will change)');

  console.log('\nPages:');
  for (const pageKey of PAGE_KEYS) {
    const data = blanks(await prisma.pageSeo.findUnique({ where: { pageKey } }), PAGE_SEO[pageKey]);
    const fields = Object.keys(data);
    console.log(`  ${pageKey.padEnd(8)} ${fields.length ? `fill ${fields.join(', ')}` : 'already filled in'}`);
    if (confirm && fields.length) await prisma.pageSeo.upsert({ where: { pageKey }, create: { pageKey, ...data }, update: data });
  }

  const events = await prisma.event.findMany({ include: { theme: true, city: true, venue: true }, orderBy: { startsAt: 'asc' } });
  let filled = 0;
  console.log('\nEvents:');
  for (const e of events) {
    const data = blanks(e, autoEventSeo(e));
    if (!Object.keys(data).length) continue;
    filled++;
    console.log(`  #${e.number} ${data.metaTitle ?? `(${Object.keys(data).join(', ')})`}`);
    if (confirm) await prisma.event.update({ where: { id: e.id }, data });
  }
  console.log(`${filled} of ${events.length} event(s) ${confirm ? 'filled in' : 'to fill in'}; the rest already have wording.`);
  if (!confirm) console.log('\nNothing changed. Run again with --confirm to fill them in.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
