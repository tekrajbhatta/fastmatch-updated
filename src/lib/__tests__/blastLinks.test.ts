import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { isSiteUrl, isTrackable, clickToken, readClickToken, trackLinks, trackableUrls } from '@/lib/blastLinks';
import { resolveCampaignEmailHtml } from '@/lib/emails/campaignEmail';
import { cleanRichHtml } from '@/lib/richTextClean';

/**
 * Tracking clicks on blast links (Gil, Dec 2026, batch 3): which links are
 * tracked, the signed /r/ tokens, and the redirect, which records a click
 * only for a token we made and only ever goes to a page on this site.
 */

const KEY = 'test-secret-for-blast-links';
const APP = 'https://fastmatch.com.au';

const h = vi.hoisted(() => ({
  links: new Map<string, string>(),
  lookups: 0,
  sql: [] as { text: string; values: unknown[] }[],
  sqlFails: false,
  allowed: true,
  sent: [] as { to: string; subject: string; html: string }[],
  transported: [] as { html: string }[],
  admin: null as any,
  campaign: null as any,
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    blastLink: { findUnique: vi.fn(async ({ where }: any) => { h.lookups++; return h.links.has(where.id) ? { url: h.links.get(where.id) } : null; }) },
    $executeRaw: vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      if (h.sqlFails) throw new Error('Foreign key constraint failed (member deleted)');
      h.sql.push({ text: strings.join('?'), values });
      return 1;
    }),
    campaign: { findUniqueOrThrow: vi.fn(async () => h.campaign), update: vi.fn(async () => h.campaign) },
  },
}));
vi.mock('@/lib/rateLimit', async (orig) => ({
  ...(await orig<typeof import('@/lib/rateLimit')>()),
  clientIp: () => '203.0.113.9',
  hitRateLimit: vi.fn(async () => ({ allowed: h.allowed, count: 1, retryAfterSeconds: 60 })),
}));
vi.mock('@/lib/auth', async (orig) => ({
  ...(await orig<typeof import('@/lib/auth')>()),
  requireAdmin: vi.fn(async () => h.admin),
}));
vi.mock('@/lib/emails/send', async (orig) => ({
  ...(await orig<typeof import('@/lib/emails/send')>()),
  sendEmail: vi.fn(async (m: { to: string; subject: string; html: string }) => { h.sent.push(m); }),
}));
// The real sender's mail connection, for "transactional emails go out as written".
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail: async (m: { html: string }) => { h.transported.push(m); } }) } }));

const saved = { ...process.env };
beforeEach(() => {
  process.env.JWT_SECRET = KEY;
  process.env.APP_URL = APP;
  h.links = new Map([['link1', `${APP}/events/abc?code=SAVE10&x=1`]]);
  h.lookups = 0; h.sql = []; h.sqlFails = false; h.allowed = true; h.sent = []; h.transported = [];
  h.admin = null; h.campaign = null;
});
afterEach(() => { process.env = { ...saved }; });

describe('pages on this site', () => {
  it('fastmatch.com.au, with or without www, and APP_URL\'s own host', () => {
    expect(isSiteUrl('https://fastmatch.com.au/events', APP)).toBe(true);
    expect(isSiteUrl('https://www.fastmatch.com.au/', APP)).toBe(true);
    expect(isSiteUrl('HTTPS://FASTMATCH.COM.AU/x', APP)).toBe(true);
    expect(isSiteUrl('http://localhost:3000/events', 'http://localhost:3000')).toBe(true);
  });

  it('never another site, however it\'s dressed up', () => {
    for (const url of [
      'https://evil.example/', 'https://fastmatch.com.au.evil.example/', 'https://evil.example/fastmatch.com.au',
      'https://fastmatch.com.au@evil.example/', 'https://user:pass@fastmatch.com.au/', '//evil.example', '/events',
      'javascript:alert(1)', 'data:text/html,hi', 'mailto:gil@fastmatch.com.au', 'tel:0412345678', 'ftp://fastmatch.com.au/', '',
    ]) expect(isSiteUrl(url, APP), url).toBe(false);
  });

  it('Unsubscribe, "Update your details" and an already tracked link aren\'t tracked', () => {
    expect(isTrackable(`${APP}/events/abc`, APP)).toBe(true);
    for (const url of [`${APP}/unsubscribe?token=abc`, `${APP}/api/unsubscribe/one-click?token=abc`, `${APP}/account/edit-profile`, `${APP}/r/a.b.c`]) {
      expect(isTrackable(url, APP), url).toBe(false);
    }
  });
});

describe('the signed token', () => {
  it('names the link and the member it was made for', () => {
    expect(readClickToken(clickToken('link1', 'm1', KEY), KEY)).toEqual({ linkId: 'link1', memberId: 'm1' });
  });

  it('a changed one, or one made with another secret, is nobody\'s', () => {
    const token = clickToken('link1', 'm1', KEY);
    const [link, member, sig] = token.split('.');
    const flip = (s: string) => s.slice(0, -1) + (s.endsWith('A') ? 'B' : 'A');
    for (const bad of [
      `${link}.m2.${sig}`, // another member
      `link2.${member}.${sig}`, // another link
      `${link}.${member}.${flip(sig)}`, // the signature edited
      clickToken('link1', 'm1', 'another-secret'),
      '', 'abc', 'a.b.c', `${token}.extra`, `${link}.${member}`, `${'x'.repeat(65)}.${member}.${sig}`,
    ]) expect(readClickToken(bad, KEY), bad).toBeNull();
  });
});

describe('a blast email\'s links', () => {
  const html = () => resolveCampaignEmailHtml(
    {
      heading: 'We’re back!',
      // Written in the blast editor (src/lib/richText.ts).
      freeText: '<!--rich--><p>Book at <a href="https://www.fastmatch.com.au/events">our events</a>, see <a href="https://venue.example.com/menu">the venue</a>, '
        + 'email <a href="mailto:gil@fastmatch.com.au">Gil</a> or call <a href="tel:0412345678">us</a>.</p>',
      bookingLink: `${APP}/events/abc?code=SAVE10&x=1`,
      photoUrl: `${APP}/api/uploads/photo.jpg`,
    },
    `${APP}/unsubscribe?token=member-token`,
    cleanRichHtml,
  );

  it('finds the two pages on this site, read as addresses (not as escaped HTML)', () => {
    expect(trackableUrls(html(), APP).sort()).toEqual([`${APP}/events/abc?code=SAVE10&x=1`, 'https://www.fastmatch.com.au/events']);
  });

  it('tracks those two, and leaves Unsubscribe, Update your details, other sites, mailto, tel and pictures as they were', () => {
    const ids = new Map([[`${APP}/events/abc?code=SAVE10&x=1`, 'linkA'], ['https://www.fastmatch.com.au/events', 'linkB']]);
    const out = trackLinks(html(), (url) => (ids.has(url) ? `${APP}/r/${clickToken(ids.get(url)!, 'm1', KEY)}` : null), APP);
    const hrefs = [...out.matchAll(/<a\b[^>]*?href="([^"]*)"/g)].map((m) => m[1]);
    const tracked = hrefs.filter((h) => h.startsWith(`${APP}/r/`)).map((h) => readClickToken(h.slice(`${APP}/r/`.length), KEY));
    expect(tracked).toEqual(expect.arrayContaining([{ linkId: 'linkA', memberId: 'm1' }, { linkId: 'linkB', memberId: 'm1' }]));
    expect(tracked).toHaveLength(2);
    expect(hrefs).toEqual(expect.arrayContaining([
      `${APP}/unsubscribe?token=member-token`, `${APP}/account/edit-profile`, 'https://venue.example.com/menu', 'mailto:gil@fastmatch.com.au',
    ]));
    expect(out).toContain(`src="${APP}/api/uploads/photo.jpg"`);
    expect(out).not.toContain('code=SAVE10');
  });

  it('tel: and other links are left exactly as written, whatever their quotes', () => {
    const raw = `<p><a href="tel:0412345678">Call</a> <a href='https://venue.example.com'>Venue</a> <a href="mailto:x@y.com">Mail</a> `
      + `<a class="b" href='${APP}/events'>Events</a> <img src="${APP}/logo.png"></p>`;
    const out = trackLinks(raw, () => `${APP}/r/tracked`, APP);
    expect(out).toBe(raw.replace(`href='${APP}/events'`, `href='${APP}/r/tracked'`));
  });

  it('a link it has no id for stays as it was', () => {
    expect(trackLinks(html(), () => null, APP)).toBe(html());
  });
});

describe('/r/<token>', () => {
  const follow = async (token: string, method = 'GET', query = '') => {
    const { GET, HEAD } = await import('@/app/r/[token]/route');
    const req = new NextRequest(`${APP}/r/${encodeURIComponent(token)}${query}`, { method });
    const res = await (method === 'HEAD' ? HEAD : GET)(req, { params: Promise.resolve({ token }) });
    return { status: res.status, to: res.headers.get('location') };
  };

  it('counts the click and goes on to the page stored for the link', async () => {
    const res = await follow(clickToken('link1', 'm1', KEY));
    expect(res).toEqual({ status: 302, to: `${APP}/events/abc?code=SAVE10&x=1` });
    expect(h.sql).toHaveLength(1);
    expect(h.sql[0].text).toMatch(/INSERT INTO `BlastClick`[\s\S]*ON DUPLICATE KEY UPDATE `lastClickedAt` = \?, `clickCount` = `clickCount` \+ 1/);
    expect(h.sql[0].values.slice(0, 2)).toEqual(['m1', 'link1']);
  });

  it('a second click adds to the same row (one statement keyed on member and link), never a second row', async () => {
    await follow(clickToken('link1', 'm1', KEY));
    await follow(clickToken('link1', 'm1', KEY));
    expect(h.sql).toHaveLength(2);
    expect(h.sql.every((s) => /ON DUPLICATE KEY UPDATE/.test(s.text) && s.values[0] === 'm1' && s.values[1] === 'link1')).toBe(true);
  });

  it('a changed or made-up token: the homepage, nothing recorded, nothing even looked up', async () => {
    const [link, , sig] = clickToken('link1', 'm1', KEY).split('.');
    for (const bad of [`${link}.m2.${sig}`, clickToken('link1', 'm1', 'another-secret'), 'not-a-token', '']) {
      expect(await follow(bad), bad).toEqual({ status: 302, to: `${APP}/` });
    }
    expect(h.sql).toHaveLength(0);
    expect(h.lookups).toBe(0);
  });

  it('never goes to another site: only the stored page, and only if it\'s on this site', async () => {
    // Nothing in the request can choose where it goes.
    expect((await follow(clickToken('link1', 'm1', KEY), 'GET', '?next=https://evil.example&url=https://evil.example')).to).toBe(`${APP}/events/abc?code=SAVE10&x=1`);
    h.sql = []; // that one was a real click
    // A stored address that isn't on this site (it never should be): the homepage, nothing recorded.
    h.links.set('link2', 'https://evil.example/phish');
    expect(await follow(clickToken('link2', 'm1', KEY))).toEqual({ status: 302, to: `${APP}/` });
    // A link that no longer exists: the homepage.
    expect(await follow(clickToken('gone', 'm1', KEY))).toEqual({ status: 302, to: `${APP}/` });
    expect(h.sql).toHaveLength(0);
  });

  it('past the rate limit, and for HEAD: on to the page, nothing recorded', async () => {
    h.allowed = false;
    expect((await follow(clickToken('link1', 'm1', KEY))).to).toBe(`${APP}/events/abc?code=SAVE10&x=1`);
    h.allowed = true;
    expect((await follow(clickToken('link1', 'm1', KEY), 'HEAD')).to).toBe(`${APP}/events/abc?code=SAVE10&x=1`);
    expect(h.sql).toHaveLength(0);
  });

  it('a member deleted since the email: still on to the page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    h.sqlFails = true;
    expect(await follow(clickToken('link1', 'gone-member', KEY))).toEqual({ status: 302, to: `${APP}/events/abc?code=SAVE10&x=1` });
  });
});

describe('never tracked', () => {
  it('a test send (to a typed-in address) goes out with its links as written', async () => {
    h.admin = { id: 'gil', isAdmin: true };
    h.campaign = { id: 'c1', subject: 'Hi', heading: 'Hi', freeText: '<p>x</p>', bookingLink: `${APP}/events/abc`, eventDetailsText: null, photoUrl: null, bannerImageUrl: null, venueLogoUrl: null, emailBody: null, smsBody: null };
    const { POST } = await import('@/app/api/admin/campaigns/[id]/test-send/route');
    const res = await POST(new NextRequest(`${APP}/api/admin/campaigns/c1/test-send`, { method: 'POST', body: JSON.stringify({ email: 'tester@example.com' }), headers: { 'content-type': 'application/json' } }), { params: Promise.resolve({ id: 'c1' }) });
    expect(res.status).toBe(200);
    expect(h.sent).toHaveLength(1);
    expect(h.sent[0].html).toContain(`href="${APP}/events/abc"`);
    expect(h.sent[0].html).not.toContain('/r/');
  });

  it('a transactional email (a booking confirmation, a password reset…) goes out exactly as written', async () => {
    process.env.MAILGUN_SMTP_USER = 'user';
    process.env.MAILGUN_SMTP_PASS = 'pass';
    const { sendEmail } = await vi.importActual<typeof import('@/lib/emails/send')>('@/lib/emails/send');
    const html = `<p>You're booked! <a href="${APP}/events/abc">See your event</a> · <a href="${APP}/reset-password?token=t">Reset your password</a></p>`;
    await sendEmail({ to: 'olivia@example.com', subject: 'Booked', html });
    expect(h.transported).toHaveLength(1);
    expect(h.transported[0].html).toBe(html);
  });
});
