import { describe, it, expect } from 'vitest';
import { AGE_GROUPS, agesShort, agesText, datesInWords, eventDateParts, inAgeGroup, nextThemedDates, ownName, suburbOf } from '@/lib/eventDisplay';

/** How the redesigned pages write an event (Dec 2026). */

describe('dates', () => {
  it('are on the event city\'s clock, whole hours without minutes', () => {
    expect(eventDateParts('2027-02-09T08:00:00Z', 'Sydney')).toEqual({ weekday: 'Tue', day: '9', month: 'Feb', time: '7 pm' });
    expect(eventDateParts('2027-02-09T08:30:00Z', 'Sydney').time).toBe('7:30 pm');
    // The same moment is still the afternoon in Perth, and the day before can end later there.
    expect(eventDateParts('2027-02-09T08:00:00Z', 'Perth')).toMatchObject({ day: '9', time: '4 pm' });
    expect(eventDateParts('2027-02-09T14:00:00Z', 'Sydney')).toMatchObject({ weekday: 'Wed', day: '10', time: '1 am' });
  });

  it('are listed by month', () => {
    expect(datesInWords(['2027-02-09T08:00:00Z'], 'Sydney')).toBe('9 February');
    expect(datesInWords(['2027-02-09T08:00:00Z', '2027-02-10T08:00:00Z', '2027-02-16T08:00:00Z'], 'Sydney')).toBe('9, 10 & 16 February');
    expect(datesInWords(['2027-02-24T08:00:00Z', '2027-03-03T08:00:00Z', '2027-03-10T08:00:00Z'], 'Sydney')).toBe('24 February, 3 & 10 March');
    // Two events on one day are one date.
    expect(datesInWords(['2027-02-09T06:00:00Z', '2027-02-09T08:00:00Z'], 'Sydney')).toBe('9 February');
  });
});

describe('the top bar', () => {
  const at = (day: string, theme: string, city = 'Sydney') => ({ startsAt: `2027-02-${day}T08:00:00Z`, theme: { name: theme }, city: { name: city } });

  it('announces the next special type of event', () => {
    expect(nextThemedDates([at('02', 'Speed dating'), at('09', 'Valentine\'s Day speed dating'), at('10', 'Valentine\'s Day speed dating'), at('12', 'Dog Lovers speed dating')]))
      .toEqual({ title: 'Valentine\'s Day speed dating in Sydney', dates: '9 & 10 February' });
  });

  it('says nothing when there is none, and stops at four dates', () => {
    expect(nextThemedDates([])).toBeNull();
    expect(nextThemedDates([at('02', 'Speed dating'), at('03', ' speed Dating ')])).toBeNull();
    expect(nextThemedDates(['01', '02', '03', '04', '05'].map((d) => at(d, 'Seniors speed dating')))?.dates).toBe('1, 2, 3 & 4 February');
    // Only the one city's dates: "in Sydney" must stay true.
    expect(nextThemedDates([at('01', 'Seniors speed dating'), at('02', 'Seniors speed dating', 'Perth')])).toEqual({ title: 'Seniors speed dating in Sydney', dates: '1 February' });
  });
});

describe('a venue\'s suburb', () => {
  it('is what follows the last comma, without the state, postcode or city', () => {
    for (const address of ['162 St Johns Road, Glebe', '162 St Johns Rd, Glebe, Sydney', '162 St Johns Rd, Glebe NSW 2037', 'Level 1, 162 St Johns Rd, Glebe, NSW, Australia']) {
      expect(suburbOf(address, 'Sydney'), address).toBe('Glebe');
    }
    expect(suburbOf('23 Walker St, North Sydney', 'Sydney')).toBe('North Sydney');
  });

  it('is the city when the address doesn\'t say', () => {
    for (const address of ['557 Crown St Surry Hills', 'Level 1, 557 Crown St Surry Hills', '1 George St, Sydney NSW 2000', '', null, undefined]) {
      expect(suburbOf(address, 'Sydney'), String(address)).toBe('Sydney');
    }
  });
});

describe('an event\'s own name', () => {
  const named = (name: string, theme = 'Speed dating') => ownName({ name, theme: { name: theme }, city: { name: 'Sydney' }, venue: { name: 'The Nocturne', address: '557 Crown St Surry Hills' } });

  it('is left out when it\'s only the ages, the type or the place', () => {
    for (const name of ['45 to 60 years', '28-40 years', 'All ages', '25 to 39', '35 to 49 years ', 'Ages 25-40 SYD NSW', 'Ages 29 to 42 years - Surry Hills', 'Speed Dating 35-50']) expect(named(name), name).toBeNull();
  });

  it('is kept when it says more', () => {
    expect(named(' All age mingle ')).toBe('All age mingle');
    expect(named('Rooftop special, 30 to 45')).toBe('Rooftop special, 30 to 45');
    expect(named('Professionals 30 to 45')).toBe('Professionals 30 to 45');
    expect(named('Professionals 30 to 45', 'Professionals speed dating')).toBeNull();
  });
});

describe('age groups', () => {
  const groups = (ageMin: number, ageMax: number) => AGE_GROUPS.filter((g) => inAgeGroup({ ageMin, ageMax }, g)).map((g) => g.join('–'));

  it('hold the events that are mostly for them', () => {
    expect(groups(25, 45)).toEqual(['25–45', '30–50']);
    expect(groups(29, 45)).toEqual(['25–45', '30–50']);
    expect(groups(30, 55)).toEqual(['25–45', '30–50']);
    expect(groups(40, 55)).toEqual(['30–50', '45–60']);
    expect(groups(45, 60)).toEqual(['45–60', '50–65']);
    expect(groups(50, 65)).toEqual(['45–60', '50–65']);
    expect(groups(60, 70)).toEqual(['50–65', '60–75']);
  });

  it('every event up to 15 years wide is in one, and one for everybody is in all it covers', () => {
    for (let from = 18; from <= 60; from++) for (const width of [0, 5, 10, 15]) expect(groups(from, from + width).length, `${from} to ${from + width}`).toBeGreaterThan(0);
    expect(groups(18, 99)).toHaveLength(AGE_GROUPS.length);
    expect(groups(25, 65)).toEqual(['25–45', '30–50', '45–60', '50–65']);
  });

  it('are written in words, and short', () => {
    expect(agesText({ ageMin: 45, ageMax: 60 })).toBe('Ages 45 to 60');
    expect(agesShort({ ageMin: 45, ageMax: 60 })).toBe('Ages 45–60');
  });
});
