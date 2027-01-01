import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { PAGE_KEYS, PAGE_SEO, SEO_FIELDS, SEO_MAX, autoEventSeo, autoSeoUpdates, eventJsonLd, jsonLdText, organizationJsonLd, websiteJsonLd, withFallback } from '@/lib/seo';
import { checkEventEdit, checkEventFields } from '@/lib/eventInput';

/** SEO wording for the public pages and events (Dec 2026). */

const h = vi.hoisted(() => ({ admin: null as any, rows: new Map<string, any>(), fails: false }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    pageSeo: {
      findMany: vi.fn(async () => [...h.rows.values()]),
      findUnique: vi.fn(async ({ where }: any) => { if (h.fails) throw new Error('database unavailable'); return h.rows.get(where.pageKey) ?? null; }),
      upsert: vi.fn(async ({ where, create, update }: any) => { const r = { ...(h.rows.get(where.pageKey) ? { ...h.rows.get(where.pageKey), ...update } : create) }; h.rows.set(where.pageKey, r); return r; }),
    },
  },
}));
vi.mock('@/lib/auth', async (orig) => ({ ...(await orig<typeof import('@/lib/auth')>()), requireAdmin: vi.fn(async () => h.admin) }));

beforeEach(() => { h.admin = { id: 'gil', isAdmin: true }; h.rows.clear(); h.fails = false; vi.stubEnv('APP_URL', 'https://fastmatch.com.au/'); });
afterEach(() => { vi.unstubAllEnvs(); });

const event = {
  id: 'e1', number: 34, draft: false, visibility: 'PUBLIC', name: '35 to 50 years', description: null as string | null, photoUrl: null as string | null, cost: '49', offering: 'ONE_DRINK', ageMin: 35, ageMax: 50,
  startsAt: new Date('2027-01-19T08:00:00Z'), theme: { name: 'Speed dating' }, city: { name: 'Sydney' },
  venue: { name: 'The Nocturne', address: '557 Crown St Surry Hills', imageUrl: '/api/uploads/n.jpg', description: 'A great intimate bar' },
};

describe('an event\'s own wording', () => {
  it('is made from its type, ages, city, venue and date in its city', () => {
    expect(autoEventSeo(event)).toEqual({
      metaTitle: 'Speed Dating Sydney, Ages 35–50, Tue 19 Jan | FastMatch',
      metaDescription: 'Speed Dating in Sydney for singles aged 35 to 50. Tuesday 19 January 2027, 7pm, The Nocturne, Sydney. $49 inc one drink. Book online.',
      keywords: '',
    });
    // Too long for Google with the name on the end.
    expect(autoEventSeo({ ...event, theme: { name: 'Blondes and Redheads speed dating' } }).metaTitle).toBe('Blondes and Redheads Speed Dating Sydney, Ages 35–50, Tue 19 Jan');
  });

  it('names the suburb, and what the price includes', () => {
    const at = (offering: string, cost: string) => autoEventSeo({ ...event, offering, cost, startsAt: new Date('2027-01-19T08:30:00Z'), venue: { name: 'The Nocturne', address: '557 Crown St, Surry Hills' } }).metaDescription;
    expect(at('NONE', '49.5')).toContain('7:30pm, The Nocturne, Surry Hills. $49.50. Book online.');
    expect(at('PRIZES', '49')).toContain('$49, prizes and giveaways. Book online.');
  });

  it('gives no price when the type says it\'s free: its price is only paid without the code', () => {
    const { metaTitle, metaDescription } = autoEventSeo({ ...event, theme: { name: 'Free speed dating' } });
    expect(metaTitle).toBe('Free Speed Dating Sydney, Ages 35–50, Tue 19 Jan | FastMatch');
    expect(metaDescription).toBe('Free Speed Dating in Sydney for singles aged 35 to 50. Tuesday 19 January 2027, 7pm, The Nocturne, Sydney. Book online.');
    expect(autoEventSeo({ ...event, theme: { name: 'Alcohol-free speed dating' } }).metaDescription).toContain('$49 inc one drink');
  });

  it('says "Free entry" when it costs nothing', () => {
    for (const name of ['Speed dating', 'Free speed dating']) expect(autoEventSeo({ ...event, cost: '0', theme: { name } }).metaDescription).toContain('The Nocturne, Sydney. Free entry, inc one drink. Book online.');
    expect(autoEventSeo({ ...event, cost: '0.00', offering: 'NONE' }).metaDescription).toContain('Free entry. Book online.');
  });

  it('a blank field is filled in, and the admin\'s own is kept', () => {
    expect(withFallback({ metaTitle: 'Mine', metaDescription: ' ', keywords: null }, autoEventSeo(event))).toEqual({ ...autoEventSeo(event), metaTitle: 'Mine' });
  });

  it('once saved, it follows a new date or venue; the admin\'s own wording doesn\'t change', () => {
    const moved = { ...event, startsAt: new Date('2027-01-26T08:00:00Z'), venue: { ...event.venue, name: 'The Nags Head' } };
    const updates = autoSeoUpdates(event, { ...moved, ...autoEventSeo(event) });
    expect(updates).toEqual({ metaTitle: expect.stringContaining('Tue 26 Jan'), metaDescription: expect.stringContaining('Tuesday 26 January 2027, 7pm, The Nags Head') });
    expect(autoSeoUpdates(event, { ...moved, ...autoEventSeo(event), metaDescription: 'Gil wrote this' })).toEqual({ metaTitle: autoEventSeo(moved).metaTitle });
    expect(autoSeoUpdates(event, { ...moved, metaTitle: null, metaDescription: null, keywords: null })).toEqual({});
    expect(autoSeoUpdates(event, { ...event, ...autoEventSeo(event) })).toEqual({});
  });

  it('wording saved before the redesign still follows an edit, and is left alone by one that wouldn\'t have changed it', () => {
    const saved = {
      metaTitle: 'Speed Dating 35 to 50 Years in Sydney | FastMatch',
      metaDescription: 'Join FastMatch for Speed Dating in Sydney at The Nocturne on Tuesday 19 January 2027. Meet local singles aged 35 to 50 face to face. Book your spot online today.',
      keywords: 'speed dating Sydney, singles events in Sydney, 35 to 50 speed dating Sydney, Fastmatch Sydney, Fastmatch dating',
    };
    const moved = { ...event, startsAt: new Date('2027-01-26T08:00:00Z') };
    expect(autoSeoUpdates(event, { ...moved, ...saved })).toEqual({ metaDescription: autoEventSeo(moved).metaDescription });
    const older = { ...event, ageMin: 40 };
    expect(autoSeoUpdates(event, { ...older, ...saved })).toEqual({ ...autoEventSeo(older), keywords: null });
    expect(autoSeoUpdates(event, { ...event, cost: '55', ...saved })).toEqual({});
  });

  it('is saved from the event form, blank as nothing, and isn\'t touched by an edit that leaves it out', () => {
    const form = {
      themeId: 't', name: 'n', startsAt: '2027-01-19T08:00:00Z', cityId: 'c', venueId: 'v', ageMin: 35, ageMax: 50, cost: 49, maxMen: 12, maxWomen: 12,
      metaTitle: '  My   title ', metaDescription: '', keywords: 'x'.repeat(SEO_MAX.keywords + 1),
    };
    const long = checkEventFields(form);
    expect(long.ok ? {} : long.fieldErrors).toHaveProperty('keywords');
    expect(checkEventFields({ ...form, keywords: '' })).toMatchObject({ ok: true, data: { metaTitle: 'My title', metaDescription: null, keywords: null } });
    const edit = checkEventEdit({ cost: 55 }, event);
    expect(edit.ok && Object.keys(edit.data)).toEqual(['cost']);
  });
});

describe('robots.txt', () => {
  it('lets search engines load what public pages need, and nothing private', async () => {
    const { default: robots } = await import('@/app/robots');
    const rule = [robots().rules].flat()[0];
    // Google's rule: the longest match wins.
    const longest = (rules: string | string[] | undefined, path: string) => Math.max(-1, ...[rules ?? []].flat().filter((r) => !r.includes('*') && path.startsWith(r)).map((r) => r.length));
    const readable = (path: string) => longest(rule.allow, path) >= longest(rule.disallow, path);
    for (const p of ['/', '/events', '/events/speed-dating-35-to-50-sydney-34', '/api/events', '/api/events/e1', '/api/auth/me', '/api/cities', '/api/uploads/a.jpg']) expect(readable(p), p).toBe(true);
    for (const p of ['/admin', '/admin/seo', '/account', '/api/admin/events', '/api/account/bookings', '/api/auth/login', '/api/matches', '/api/stripe/webhook', '/api/webhooks/x']) expect(readable(p), p).toBe(false);
  });
});

describe('structured data for search engines', () => {
  it('gives the event\'s date on its city\'s clock, venue, ages and price', () => {
    expect(eventJsonLd(event, { availability: 'open', soldOut: false })).toMatchObject({
      '@type': 'Event', name: 'Speed dating, 35 to 50 years, Sydney', startDate: '2027-01-19T19:00:00+11:00', description: 'A great intimate bar',
      eventStatus: 'https://schema.org/EventScheduled', url: 'https://fastmatch.com.au/events/speed-dating-35-to-50-sydney-34', image: ['https://fastmatch.com.au/api/uploads/n.jpg'],
      location: { name: 'The Nocturne', address: { streetAddress: '557 Crown St Surry Hills', addressLocality: 'Sydney', addressRegion: 'NSW', addressCountry: 'AU' } },
      offers: { price: '49.00', priceCurrency: 'AUD', availability: 'https://schema.org/InStock' }, typicalAgeRange: '35-50', isAccessibleForFree: false,
    });
    expect(eventJsonLd({ ...event, cost: '0.00' }, { availability: 'open', soldOut: false })).toMatchObject({ offers: { price: '0.00' }, isAccessibleForFree: true });
    expect(eventJsonLd({ ...event, city: { name: 'Adelaide' } }, { availability: 'open', soldOut: true })).toMatchObject({ startDate: '2027-01-19T18:30:00+10:30', offers: { availability: 'https://schema.org/SoldOut' } });
  });

  it('gives the address part by part, and nothing that isn\'t in it', () => {
    const at = (address: string | null, city = 'Sydney') => eventJsonLd({ ...event, city: { name: city }, venue: { ...event.venue, address } }, { availability: 'open', soldOut: false }).location.address;
    const AU = { '@type': 'PostalAddress', addressCountry: 'AU' };
    expect(at('162 St Johns Rd, Glebe')).toEqual({ ...AU, streetAddress: '162 St Johns Rd', addressLocality: 'Glebe', addressRegion: 'NSW' });
    expect(at('162 St Johns Rd, Glebe NSW 2037')).toEqual({ ...AU, streetAddress: '162 St Johns Rd', addressLocality: 'Glebe', addressRegion: 'NSW', postalCode: '2037' });
    expect(at('Level 1, 557 Crown St, Surry Hills, Sydney NSW 2010, Australia')).toEqual({ ...AU, streetAddress: 'Level 1, 557 Crown St', addressLocality: 'Surry Hills', addressRegion: 'NSW', postalCode: '2010' });
    expect(at('25/1 Bligh St, Sydney')).toEqual({ ...AU, streetAddress: '25/1 Bligh St', addressLocality: 'Sydney', addressRegion: 'NSW' });
    expect(at('23 Walker St, North Sydney')).toEqual({ ...AU, streetAddress: '23 Walker St', addressLocality: 'North Sydney', addressRegion: 'NSW' });
    expect(at('1 Eagle St, Brisbane City', 'Brisbane')).toEqual({ ...AU, streetAddress: '1 Eagle St', addressLocality: 'Brisbane City', addressRegion: 'QLD' });
    expect(at(null, 'Perth')).toEqual({ ...AU, addressLocality: 'Perth', addressRegion: 'WA' });
    expect(at('5 High St', 'Albury')).toEqual({ ...AU, streetAddress: '5 High St', addressLocality: 'Albury' });
  });

  it('never says how many places there are', () => {
    const data = eventJsonLd({ ...event, maxMen: 12, maxWomen: 12 } as typeof event, { availability: 'open', soldOut: false });
    expect(JSON.stringify(data)).not.toMatch(/capacity|inventory|attendee|"12"|:12\b/i);
  });

  it('a cancelled or finished event has no tickets, and a cancelled one says so', () => {
    expect(eventJsonLd(event, { availability: 'cancelled', soldOut: false })).toMatchObject({ eventStatus: 'https://schema.org/EventCancelled' });
    for (const availability of ['cancelled', 'finished'] as const) expect(eventJsonLd(event, { availability, soldOut: false })).not.toHaveProperty('offers');
  });

  it('text typed by an admin can\'t close the script tag', () => {
    const text = jsonLdText(eventJsonLd({ ...event, name: '</script><script>alert(1)</script>' }, { availability: 'open', soldOut: false }));
    expect(text).not.toContain('<');
    expect(JSON.parse(text).name).toContain('</script>');
  });

  it('the homepage gives the company and the site\'s name, and an event points to the same company', () => {
    const company = organizationJsonLd(), site = websiteJsonLd();
    expect(company).toMatchObject({ '@type': 'Organization', name: 'FastMatch', url: 'https://fastmatch.com.au/', alternateName: ['Fast Match', 'Fastmatch'], foundingDate: '1999', logo: 'https://fastmatch.com.au/logo.png' });
    expect(site).toMatchObject({ '@type': 'WebSite', name: 'FastMatch', url: 'https://fastmatch.com.au/', alternateName: ['Fast Match', 'Fastmatch', 'fastmatch.com.au'] });
    expect(company['@id']).toBe('https://fastmatch.com.au/#organization');
    expect(site.publisher['@id']).toBe(company['@id']);
    expect(eventJsonLd(event, { availability: 'open', soldOut: false }).organizer['@id']).toBe(company['@id']);
  });
});

describe('the public pages', () => {
  it('every built-in wording fits its box', () => {
    for (const k of PAGE_KEYS) for (const f of SEO_FIELDS) expect(PAGE_SEO[k][f].length, `${k}.${f}`).toBeLessThanOrEqual(SEO_MAX[f]);
  });

  it('show what\'s saved, then the built-in wording, even if it can\'t be read', async () => {
    const { pageMetadata } = await import('@/lib/seoMetadata');
    expect(await pageMetadata('events')).toMatchObject({ title: { absolute: PAGE_SEO.events.metaTitle }, alternates: { canonical: 'https://fastmatch.com.au/events' }, openGraph: { title: PAGE_SEO.events.metaTitle } });
    h.rows.set('events', { pageKey: 'events', metaTitle: 'Saved', metaDescription: null, keywords: null });
    expect(await pageMetadata('events')).toMatchObject({ title: { absolute: 'Saved' }, description: PAGE_SEO.events.metaDescription });
    h.fails = true;
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await pageMetadata('home')).toMatchObject({ title: { absolute: PAGE_SEO.home.metaTitle } });
    logged.mockRestore();
  });

  it('show a picture when they\'re shared: their own, or ours', async () => {
    const { seoMetadata, pageMetadata } = await import('@/lib/seoMetadata');
    expect(await pageMetadata('home')).toMatchObject({ openGraph: { images: [{ url: 'https://fastmatch.com.au/photos/share.jpg', width: 1200, height: 630 }] } });
    expect(seoMetadata(autoEventSeo(event), '/events/x', '/api/uploads/a.jpg')).toMatchObject({ openGraph: { images: ['https://fastmatch.com.au/api/uploads/a.jpg'] } });
    expect(existsSync(path.join(process.cwd(), 'public/photos/share.jpg'))).toBe(true);
  });

  it('take over from the old site\'s pages', async () => {
    const { default: config } = await import('../../../next.config.mjs');
    const old = await config.redirects!();
    expect(old.length).toBeGreaterThan(5);
    for (const { source, destination, ...rest } of old) {
      expect(rest).toEqual({ permanent: true });
      expect(existsSync(path.join(process.cwd(), 'src/app', destination, 'page.tsx')), `${source} goes to ${destination}`).toBe(true);
      expect(existsSync(path.join(process.cwd(), 'src/app', source.split('/')[1])), `${source} is a page here`).toBe(false);
    }
  });

  it('are edited by Gil only, one known page at a time', async () => {
    const { PUT, GET } = await import('@/app/api/admin/seo/route');
    const put = (body: unknown) => PUT(new NextRequest('https://fastmatch.com.au/api/admin/seo', { method: 'PUT', body: JSON.stringify(body), headers: { origin: 'https://fastmatch.com.au', host: 'fastmatch.com.au' } }));
    expect(await (await put({ pageKey: 'contact', metaTitle: ' Talk to us ', metaDescription: '', keywords: '' })).json()).toEqual({ metaTitle: 'Talk to us', metaDescription: null, keywords: null });
    expect((await put({ pageKey: 'nope', metaTitle: 'x' })).status).toBe(400);
    expect((await put({ pageKey: 'contact', metaTitle: 'x'.repeat(SEO_MAX.metaTitle + 1) })).status).toBe(400);
    h.admin = null;
    expect((await put({ pageKey: 'contact', metaTitle: 'x' })).status).toBe(403);
    expect((await GET(new NextRequest('https://fastmatch.com.au/api/admin/seo'))).status).toBe(403);
  });
});
