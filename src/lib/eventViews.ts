import { prisma } from './prisma';

/**
 * Event pages a member opened while logged in (Gil, Dec 2026), for the
 * admin's member page: one EventView row per member and event, with the
 * first and last time and how many times.
 *
 * Only real page opens count. The event page is drawn in the browser, and it
 * reports the view itself once it's open there (POST /api/events/:id/view,
 * src/lib/pageShown.ts): a link prefetch downloads the page but never runs
 * it, so it can't count. As well, any request that says it's a prefetch is
 * ignored here. Gil and franchisees aren't counted.
 */

/** Does this request say it's a prefetch (Next's own, or the browser's)? */
export function isPrefetch(headers: Headers): boolean {
  const purpose = `${headers.get('sec-purpose') ?? ''} ${headers.get('purpose') ?? ''} ${headers.get('x-purpose') ?? ''} ${headers.get('x-moz') ?? ''}`.toLowerCase();
  return headers.get('next-router-prefetch') !== null || /\b(prefetch|prerender|preview)\b/.test(purpose);
}

/**
 * Counts one view: the row is made the first time, and after that only the
 * last time and the count change. One statement, so two at once can't make
 * two rows. The times come from here (UTC, as Prisma keeps them), not the
 * database's clock, which is on Sydney time on the server.
 */
export async function recordEventView(memberId: string, eventId: string, now: Date = new Date()): Promise<void> {
  await prisma.$executeRaw`
    INSERT INTO \`EventView\` (\`memberId\`, \`eventId\`, \`firstViewedAt\`, \`lastViewedAt\`, \`viewCount\`)
    VALUES (${memberId}, ${eventId}, ${now}, ${now}, 1)
    ON DUPLICATE KEY UPDATE \`lastViewedAt\` = ${now}, \`viewCount\` = \`viewCount\` + 1`;
}
