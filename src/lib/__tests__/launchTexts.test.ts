import { describe, it, expect } from 'vitest';
import { EVENTS, textChanges } from '@/lib/launchTexts';
import { suburbOf } from '@/lib/eventDisplay';
import { autoEventSeo } from '@/lib/seo';

/** The words the go-live script writes into the live database (30 Dec 2026). */
describe('the go-live texts', () => {
  const changes = textChanges();
  const to = (table: string, field: string) => changes.filter((c) => c.table === table && c.field === field).map((c) => c.to!);
  const free = EVENTS.filter((e) => e.facts.themeId === EVENTS[0].facts.themeId);

  it('change each box once, and only words', () => {
    expect(new Set(changes.map((c) => `${c.table} ${c.key} ${c.field}`)).size).toBe(changes.length);
    expect([...new Set(changes.map((c) => `${c.table}.${c.field}`))].sort()).toEqual([
      'event.description', 'event.keywords', 'event.metaDescription', 'event.metaTitle', 'eventTheme.name',
      'pageSeo.keywords', 'pageSeo.metaDescription', 'pageSeo.metaTitle', 'venue.address', 'venue.description', 'venue.name',
    ]);
    for (const c of changes) expect(c.from, `${c.label}, ${c.field}`).not.toBe(c.to);
  });

  it('claim nothing we can\'t prove, and leave prices, dates and numbers of places to the page', () => {
    for (const c of changes) if (c.to) expect(c.to, `${c.label}, ${c.field}`).not.toMatch(/original|pioneer|since 1999|fast date|fast match|Fastmatch|hurry|persons|maximum|\$\d|202\d|’|!!/);
  });

  it('give the free code on the free events and nowhere else, first of all', () => {
    expect(free.map((e) => e.number)).toEqual([41, 37, 46]);
    for (const e of EVENTS) {
      expect(e.to[0].startsWith('Free with the code FMFEBFREE. '), `#${e.number}`).toBe(free.includes(e));
      expect(/FMFEBFREE/.test(e.to.join(' ')), `#${e.number}`).toBe(free.includes(e));
    }
    // What shows on the card, after the code.
    expect(new Set(EVENTS.map((e) => e.to[0].replace('Free with the code FMFEBFREE. ', '').slice(0, 30))).size).toBe(EVENTS.length);
  });

  it('give each venue a suburb, and each event a title that fits in Google with our name', () => {
    expect(to('venue', 'address').map((a) => suburbOf(a, 'Sydney'))).toEqual(['Surry Hills', 'Glebe']);
    for (const e of EVENTS) {
      const seo = autoEventSeo({ ...e.facts, theme: { name: free.includes(e) ? 'Free speed dating' : 'Speed dating' }, city: { name: 'Sydney' }, venue: { name: 'V', address: '1 St, Glebe' } });
      expect(seo.metaTitle, `#${e.number}`).toMatch(/ \| FastMatch$/);
      expect(seo.metaDescription.includes('$49'), `#${e.number}`).toBe(!free.includes(e));
    }
  });
});
