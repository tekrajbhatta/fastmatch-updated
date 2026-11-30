import { prisma } from '../prisma';
import { urlHash } from '../blastLinks';

/** Longest address a BlastLink holds (its column); a longer link is left untracked. */
export const MAX_TRACKED_URL = 2048;

/**
 * The BlastLink id for each of these addresses in this blast (src/lib/blastLinks.ts),
 * made the first time it's needed. Two batches of the same send at once
 * can't make two: the blast and address are unique together.
 */
export async function ensureBlastLinks(campaignId: string, urls: string[]): Promise<Map<string, string>> {
  const rows = [...new Set(urls)].filter((url) => url.length <= MAX_TRACKED_URL).map((url) => ({ campaignId, url, urlHash: urlHash(url) }));
  if (rows.length === 0) return new Map();
  await prisma.blastLink.createMany({ data: rows, skipDuplicates: true });
  const found = await prisma.blastLink.findMany({ where: { campaignId, urlHash: { in: rows.map((r) => r.urlHash) } }, select: { id: true, url: true } });
  return new Map(found.map((l) => [l.url, l.id]));
}

/**
 * Counts one click of a tracked link by a member: the row is made the first
 * time, and after that only the last time and the count change. One
 * statement, so two clicks at once can't make two rows. The times come from
 * here (UTC, as Prisma keeps them), not the database's clock (Sydney time on
 * the server).
 */
export async function recordBlastClick(memberId: string, linkId: string, now: Date = new Date()): Promise<void> {
  await prisma.$executeRaw`
    INSERT INTO \`BlastClick\` (\`memberId\`, \`linkId\`, \`firstClickedAt\`, \`lastClickedAt\`, \`clickCount\`)
    VALUES (${memberId}, ${linkId}, ${now}, ${now}, 1)
    ON DUPLICATE KEY UPDATE \`lastClickedAt\` = ${now}, \`clickCount\` = \`clickCount\` + 1`;
}
