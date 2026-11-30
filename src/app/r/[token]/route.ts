import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { readClickToken, isSiteUrl } from '@/lib/blastLinks';
import { recordBlastClick } from '@/lib/campaigns/blastClicks';
import { hitRateLimit, rateKey, clientIp, MINUTE } from '@/lib/rateLimit';

/**
 * GET /r/<token> — a tracked link in a blast email (src/lib/blastLinks.ts):
 * counts the member's click, then sends them on (302) to the page.
 *
 *   - The page is the one stored for that link, and only ever a page on this
 *     site: never an address taken from the request.
 *   - A token we didn't make, or one that was changed: the homepage, and
 *     nothing is recorded.
 *   - More than CLICKS_PER_MINUTE from one internet address: they still get
 *     to the page, but nothing more is recorded.
 *   - HEAD (link checkers ask that way): sent on, nothing recorded.
 */
export const dynamic = 'force-dynamic';

const CLICKS_PER_MINUTE = 60;

function goTo(url: string): NextResponse {
  const res = NextResponse.redirect(url, 302);
  // Every click reaches the site (not a cached answer), and the link isn't indexed.
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex');
  return res;
}

const homepage = (req: NextRequest) => goTo(`${(process.env.APP_URL || req.nextUrl.origin).replace(/\/+$/, '')}/`);

async function follow(req: NextRequest, token: string, record: boolean): Promise<NextResponse> {
  try {
    const read = readClickToken(token);
    if (!read) return homepage(req);
    const link = await prisma.blastLink.findUnique({ where: { id: read.linkId }, select: { url: true } });
    // Checked again as it goes out: only ever a page on this site.
    if (!link || !isSiteUrl(link.url)) return homepage(req);
    if (record && (await hitRateLimit(rateKey('blast-click-ip', clientIp(req)), CLICKS_PER_MINUTE, MINUTE)).allowed) {
      // Not counted (the member was deleted since, say): they still get to the page.
      await recordBlastClick(read.memberId, read.linkId).catch((err) => console.error('Blast click not recorded', err));
    }
    return goTo(link.url);
  } catch (err) {
    console.error('Blast link failed', err);
    return homepage(req);
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  return follow(req, (await ctx.params).token, true);
}

export async function HEAD(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  return follow(req, (await ctx.params).token, false);
}
