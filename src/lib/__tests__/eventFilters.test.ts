import { describe, it, expect } from 'vitest';
import { filterChoices, filterEvents, filtersOn, NO_FILTERS, usableFilters, type EventFilters, type FilterableEvent } from '@/lib/eventFilters';

/** The filters above Upcoming Events (Dec 2026). */

const event = (id: number, over: Partial<FilterableEvent>) => ({ id, city: 'Sydney', type: 'Speed dating', month: '2027-02', ageMin: 30, ageMax: 45, words: '', ...over });
const EVENTS = [
  event(37, { type: "Valentine's Day Speed Dating", ageMin: 45, ageMax: 60, words: "Valentine's Day Speed Dating Tuesday 9 February 2027 The Nag's Head 162 St Johns Rd, Glebe $49 A cosy evening" }),
  event(46, { type: "Valentine's Day Speed Dating", words: "Valentine's Day Speed Dating Wednesday 10 February 2027 The Nocturne 557 Crown St, Surry Hills Cocktails and café tables" }),
  event(41, { ageMin: 45, ageMax: 60, words: 'Speed dating Tuesday 23 February 2027 The Nocturne 557 Crown St, Surry Hills' }),
  event(52, { month: '2027-03', ageMin: 29, ageMax: 45, words: 'Speed dating Wednesday 3 March 2027 The Nocturne 557 Crown St, Surry Hills inc one drink' }),
];
const left = (f: Partial<EventFilters>) => filterEvents(EVENTS, { ...NO_FILTERS, ...f }).map((e) => e.id);

describe('what a visitor can choose from', () => {
  it('is only what the list has: months in order, the rest by name', () => {
    expect(filterChoices([...EVENTS].reverse())).toEqual({
      cities: ['Sydney'],
      months: [{ value: '2027-02', label: 'February' }, { value: '2027-03', label: 'March' }],
      types: ['Speed dating', "Valentine's Day Speed Dating"],
    });
    expect(filterChoices([])).toEqual({ cities: [], months: [], types: [] });
  });

  it('names the year when the same month comes twice', () => {
    expect(filterChoices([event(1, { month: '2027-02' }), event(2, { month: '2027-12' }), event(3, { month: '2028-02' })]).months.map((m) => m.label))
      .toEqual(['February 2027', 'December', 'February 2028']);
  });
});

describe('the events left', () => {
  it('are all of them until something is chosen', () => {
    expect(left({})).toEqual([37, 46, 41, 52]);
    expect(filtersOn(NO_FILTERS)).toBe(0);
  });

  it('include the age, at both ends', () => {
    expect(left({ age: '45' })).toEqual([37, 46, 41, 52]);
    expect(left({ age: '46' })).toEqual([37, 41]);
    expect(left({ age: '29' })).toEqual([52]);
    expect(left({ age: '17' })).toEqual([]);
  });

  it('wait for the whole age while it is typed', () => {
    for (const age of ['', '4', ' ', '4.5', '-3']) {
      expect(left({ age }), age).toHaveLength(4);
      expect(filtersOn({ ...NO_FILTERS, age }), age).toBe(0);
    }
  });

  it('have every word of the search, in any order', () => {
    expect(left({ search: 'glebe' })).toEqual([37]);
    expect(left({ search: 'hills surry' })).toEqual([46, 41, 52]);
    expect(left({ search: 'Crown St, March' })).toEqual([52]);
    expect(left({ search: 'drink' })).toEqual([52]);
    expect(left({ search: 'melbourne' })).toEqual([]);
    expect(left({ search: '   ' })).toHaveLength(4);
  });

  it('are found with or without apostrophes and accents, from the start of a word', () => {
    for (const search of ['nags head', "Nag's", 'NAG’S HE']) expect(left({ search }), search).toEqual([37]);
    expect(left({ search: 'valentines' })).toEqual([37, 46]);
    expect(left({ search: 'cafe' })).toEqual([46]);
    // Not from the middle: "row" is in "Crown".
    expect(left({ search: 'row' })).toEqual([]);
  });

  it('match every filter that is on', () => {
    expect(left({ type: 'Speed dating' })).toEqual([41, 52]);
    expect(left({ month: '2027-02', age: '50' })).toEqual([37, 41]);
    expect(left({ month: '2027-02', age: '50', type: 'Speed dating', search: 'nocturne' })).toEqual([41]);
    expect(filtersOn({ city: 'Sydney', month: '2027-02', age: '50', type: 'Speed dating', search: 'nocturne' })).toBe(5);
  });
});

describe('a choice the list doesn\'t have', () => {
  const two = filterChoices([...EVENTS, event(60, { city: 'Perth' })]);

  it('counts as all', () => {
    expect(usableFilters({ ...NO_FILTERS, city: 'Atlantis', month: '2026-12', type: 'Trivia' }, two)).toEqual(NO_FILTERS);
    expect(usableFilters({ ...NO_FILTERS, search: 'glebe', age: '45' }, two)).toEqual({ ...NO_FILTERS, search: 'glebe', age: '45' });
  });

  it('is found however a link writes it, and counts for nothing when it\'s the only one', () => {
    expect(usableFilters({ ...NO_FILTERS, city: ' sydney' }, two).city).toBe('Sydney');
    expect(usableFilters({ ...NO_FILTERS, city: 'Sydney' }, filterChoices(EVENTS)).city).toBe('');
  });
});
