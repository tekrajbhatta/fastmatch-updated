import { describe, it, expect } from 'vitest';
import { EVENTS, textChanges } from '@/lib/launchTexts';
import { suburbOf } from '@/lib/eventDisplay';
import { autoEventSeo } from '@/lib/seo';

/** The words the go-live script writes into the live database (30 Dec 2026). */
describe('the go-live texts', () => {
  const changes = textChanges();
  const to = (table: string, field: string) => changes.filter((c) => c.table === table && c.field === field).map((c) => c.to);
  const free = EVENTS.filter((e) => e.free);

  it('change each box once: words, and nothing of an event\'s date, place or ages', () => {
    expect(new Set(changes.map((c) => `${c.table} ${c.key} ${c.field}`)).size).toBe(changes.length);
    expect([...new Set(changes.map((c) => `${c.table}.${c.field}`))].sort()).toEqual([
      'event.cost', 'event.description', 'event.fastmatchDiscounts', 'event.keywords', 'event.metaDescription', 'event.metaTitle', 'eventTheme.name',
      'pageSeo.keywords', 'pageSeo.metaDescription', 'pageSeo.metaTitle', 'venue.address', 'venue.description', 'venue.name',
    ]);
    for (const c of changes) expect(c.from, `${c.label}, ${c.field}`).not.toBe(c.to);
  });

  it('claim nothing we can\'t prove, and leave prices, dates and numbers of places to the page', () => {
    for (const c of changes) if (typeof c.to === 'string') expect(c.to, `${c.label}, ${c.field}`).not.toMatch(/original|pioneer|since 1999|fast date|fast match|Fastmatch|hurry|persons|maximum|\$\d|202\d|’|!!/);
  });

  it('make the three events of the free type free, without a code, and no other', () => {
    expect(free.map((e) => e.number)).toEqual([41, 37, 46]);
    expect(EVENTS.filter((e) => e.facts.themeId === free[0].facts.themeId)).toEqual(free);
    for (const field of ['cost', 'fastmatchDiscounts']) expect(changes.filter((c) => c.field === field).map((c) => [c.key, c.to])).toEqual(free.map((e) => [e.number, field === 'cost' ? 0 : false]));
    for (const e of EVENTS) {
      expect(/nothing to pay/.test(e.to.join(' ')), `#${e.number}`).toBe(!!e.free);
      expect(e.to.join(' '), `#${e.number}`).not.toMatch(/FMFEBFREE|FMDCFREE|\bcode\b/i);
    }
    // What shows on the card.
    expect(new Set(EVENTS.map((e) => e.to[0].slice(0, 30))).size).toBe(EVENTS.length);
  });

  it('give each venue a suburb, and each event a title that fits in Google with our name', () => {
    expect(to('venue', 'address').map((a) => suburbOf(String(a), 'Sydney'))).toEqual(['Surry Hills', 'Glebe']);
    for (const e of EVENTS) {
      const seo = autoEventSeo({ ...e.facts, cost: e.free ? 0 : e.facts.cost, theme: { name: e.free ? 'Free speed dating' : 'Speed dating' }, city: { name: 'Sydney' }, venue: { name: 'V', address: '1 St, Glebe' } });
      expect(seo.metaTitle, `#${e.number}`).toMatch(/ \| FastMatch$/);
      expect(seo.metaDescription, `#${e.number}`).toContain(e.free ? 'Free entry. Book online.' : '$49 inc one drink. Book online.');
    }
  });
});
