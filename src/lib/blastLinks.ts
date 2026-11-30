import crypto from 'crypto';

/**
 * Tracking clicks on the links in blast emails (Gil, Dec 2026), done by the
 * site, not by Mailgun (its click tracking on our plan uses plain-http links,
 * which Chrome warns about).
 *
 * As a blast email goes to a member, each link in it to a page on this site
 * (fastmatch.com.au) becomes https://fastmatch.com.au/r/<link>.<member>.<signature>:
 *   - <link> is a BlastLink row: the blast and the address the link goes to.
 *     The address is only ever read from that row, never from the link, so
 *     nobody can make a link that goes anywhere else;
 *   - <member> is who the email was sent to;
 *   - <signature> is an HMAC of both with the site's secret (JWT_SECRET, the
 *     same one the Unsubscribe links rely on), so a link can't be guessed or
 *     changed to another member or link. No expiry: links in old emails keep
 *     working.
 * /r/<token> (src/app/r/[token]/route.ts) counts the click, then sends the
 * member on to the page.
 *
 * Not tracked: Unsubscribe, the one-click unsubscribe, "Update your details",
 * links to other sites (a venue's website), tel: and mailto:. Test sends and
 * transactional emails (password resets, confirmations, bookings) never come
 * through here: only the blast send uses it (src/lib/campaigns/runSend.ts).
 *
 * No Prisma import: pure, so it's tested directly.
 */

/** The hosts that are this site: APP_URL's, and fastmatch.com.au with or without www. */
export function siteHosts(appUrl: string | undefined = process.env.APP_URL): Set<string> {
  const hosts = new Set(['fastmatch.com.au', 'www.fastmatch.com.au']);
  try {
    if (appUrl) hosts.add(new URL(appUrl).host.toLowerCase());
  } catch { /* no APP_URL: the two above */ }
  return hosts;
}

/** Is this an http(s) address on this site? Anything else (another site, javascript:, mailto:, tel:) isn't. */
export function isSiteUrl(url: string, appUrl?: string): boolean {
  let u: URL;
  try { u = new URL(url); } catch { return false; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  if (u.username || u.password) return false;
  return siteHosts(appUrl).has(u.host.toLowerCase());
}

/** Pages a link to is never tracked: unsubscribing, "Update your details", and a tracked link itself. */
const UNTRACKED_PATHS = [/^\/unsubscribe(\/|$)/i, /^\/api\/unsubscribe(\/|$)/i, /^\/account\/edit-profile\/?$/i, /^\/r\//i];

/** Is this a link a blast email tracks? */
export function isTrackable(url: string, appUrl?: string): boolean {
  if (!isSiteUrl(url, appUrl)) return false;
  const path = new URL(url).pathname;
  return !UNTRACKED_PATHS.some((p) => p.test(path));
}

/** SHA-256 of an address: BlastLink's unique key with the blast. */
export const urlHash = (url: string) => crypto.createHash('sha256').update(url).digest('hex');

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET is not set: blast links can\'t be signed.');
  return s;
}

const ID = '[A-Za-z0-9_-]{1,64}';
const TOKEN = new RegExp(`^(${ID})\\.(${ID})\\.([A-Za-z0-9_-]{22})$`);

/** The signature of a link for a member: 128 bits of an HMAC-SHA256, base64url. */
function signature(linkId: string, memberId: string, key: string): string {
  return crypto.createHmac('sha256', key).update(`blast-click|${linkId}|${memberId}`).digest().subarray(0, 16).toString('base64url');
}

/** The token in a member's tracked link. */
export function clickToken(linkId: string, memberId: string, key: string = secret()): string {
  return `${linkId}.${memberId}.${signature(linkId, memberId, key)}`;
}

/** The link and member a token is for, or null if it's not one we made (or it was changed). */
export function readClickToken(token: string, key: string = secret()): { linkId: string; memberId: string } | null {
  const m = TOKEN.exec(token);
  if (!m) return null;
  const [, linkId, memberId, sig] = m;
  const expected = Buffer.from(signature(linkId, memberId, key));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  return { linkId, memberId };
}

/** The tracked link itself: https://fastmatch.com.au/r/<token>. */
export function clickUrl(linkId: string, memberId: string, appUrl: string | undefined = process.env.APP_URL, key?: string): string {
  return `${(appUrl ?? '').replace(/\/+$/, '')}/r/${clickToken(linkId, memberId, key)}`;
}

/** An href as written in the HTML, read back as an address (the email escapes &, <, >, " and '). */
function decodeHref(href: string): string {
  return href
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

// Each link's href, double- or single-quoted (only <a> tags: never an image).
const ANCHOR_HREF = /(<a\b[^>]*?\bhref\s*=\s*)(["'])(.*?)\2/gi;

/** The different addresses on this site that an email's links go to, and would be tracked. */
export function trackableUrls(html: string, appUrl?: string): string[] {
  const found = new Set<string>();
  for (const m of html.matchAll(ANCHOR_HREF)) {
    const url = decodeHref(m[3]);
    if (isTrackable(url, appUrl)) found.add(url);
  }
  return [...found];
}

/**
 * The email with each trackable link's href replaced by `hrefFor(address)`.
 * A link it gives null for (or one that isn't trackable) is left as it was.
 */
export function trackLinks(html: string, hrefFor: (url: string) => string | null, appUrl?: string): string {
  return html.replace(ANCHOR_HREF, (whole, start: string, quote: string, href: string) => {
    const url = decodeHref(href);
    if (!isTrackable(url, appUrl)) return whole;
    const tracked = hrefFor(url);
    return tracked ? `${start}${quote}${tracked}${quote}` : whole;
  });
}
