import { describe, it, expect } from 'vitest';
import { Prisma } from '@prisma/client';
import { AGE_GROUPS, agesShort, agesText, bannerEvent, datesInWords, dayOrdinal, eventDateParts, eventsNearAge, firstSentence, inAgeGroup, nextThemedDates, ownName, suburbOf } from '@/lib/eventDisplay';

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
    expect(datesInWords(['2027-02-24T08:00:00Z', '2027-03-03T08:00:00Z', '2027-03-10T08:00:00Z'], 'Sydney', 'short')).toBe('24 Feb, 3 & 10 Mar');
    // Two events on one day are one date.
    expect(datesInWords(['2027-02-09T06:00:00Z', '2027-02-09T08:00:00Z'], 'Sydney')).toBe('9 February');
  });
});

describe('the top bar', () => {
  const at = (day: string, theme: string, city = 'Sydney') => ({ startsAt: `2027-02-${day}T08:00:00Z`, theme: { name: theme }, city: { name: city } });

  it('announces the next special type of event', () => {
    expect(nextThemedDates([at('02', 'Speed dating'), at('09', 'Valentine\'s Day speed dating'), at('10', 'Valentine\'s Day speed dating'), at('12', 'Dog Lovers speed dating')]))
      .toEqual({ title: 'Valentine\'s Day speed dating in Sydney', dates: '9 & 10 February', short: 'Valentine\'s Day events: 9 & 10 Feb' });
  });

  it('says nothing when there is none, and stops at four dates', () => {
    expect(nextThemedDates([])).toBeNull();
    expect(nextThemedDates([at('02', 'Speed dating'), at('03', ' speed Dating ')])).toBeNull();
    expect(nextThemedDates(['01', '02', '03', '04', '05'].map((d) => at(d, 'Seniors speed dating')))?.dates).toBe('1, 2, 3 & 4 February');
    // Only the one city's dates: "in Sydney" must stay true.
    expect(nextThemedDates([at('01', 'Seniors speed dating'), at('02', 'Seniors speed dating', 'Perth')])).toEqual({ title: 'Seniors speed dating in Sydney', dates: '1 February', short: 'Seniors events: 1 Feb' });
  });

  it('has a short line for phones, with the same dates', () => {
    const free = ['2027-01-27', '2027-02-02', '2027-02-03'].map((d) => ({ startsAt: `${d}T08:00:00Z`, theme: { name: 'Free speed dating ' }, city: { name: 'Sydney' } }));
    expect(nextThemedDates(free)).toEqual({ title: 'Free speed dating in Sydney', dates: '27 January, 2 & 3 February', short: 'Free events: 27 Jan, 2 & 3 Feb' });
    // Never called free by mistake, and a type with other words keeps its name.
    expect(nextThemedDates([at('09', 'Speed dating for seniors')])?.short).toBe('Speed dating for seniors: 9 Feb');
  });
});

describe('the event in the homepage\'s banner', () => {
  const event = (id: string, cost: unknown, x: Partial<{ bookedByMe: boolean; soldOut: boolean; fullForYou: boolean }> = {}) => ({ id, cost, bookedByMe: false, soldOut: false, fullForYou: false, ...x });

  it('is the first paid one, also when free ones come before it', () => {
    expect(bannerEvent([event('a', 0), event('b', '0.00'), event('c', new Prisma.Decimal(0)), event('d', new Prisma.Decimal(49)), event('e', 49)])?.id).toBe('d');
    expect(bannerEvent([event('a', '49'), event('b', 0)])?.id).toBe('a');
  });

  it('is one this visitor can still book', () => {
    expect(bannerEvent([event('a', 49, { soldOut: true }), event('b', 49, { bookedByMe: true }), event('c', 49, { fullForYou: true }), event('d', 0), event('e', 49)])?.id).toBe('e');
  });

  it('is a free one only when no paid one is left', () => {
    expect(bannerEvent([event('a', 0, { soldOut: true }), event('b', 0), event('c', 49, { soldOut: true })])?.id).toBe('b');
    expect(bannerEvent([event('a', 0, { soldOut: true })])).toBeUndefined();
    expect(bannerEvent([])).toBeUndefined();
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
    expect(agesShort({ ageMin: 45, ageMax: 60 })).toBe('45–60');
  });
});

describe('more events near your age', () => {
  const e = (id: string, ageMin: number, ageMax: number, day: number, more = {}) =>
    ({ id, ageMin, ageMax, startsAt: `2027-03-${String(day).padStart(2, '0')}T08:00:00Z`, soldOut: false, fullForYou: false, bookedByMe: false, ...more });
  const here = e('here', 45, 60, 9);
  const all = [here, e('a', 20, 35, 1), e('b', 50, 65, 2), e('c', 45, 60, 20), e('d', 40, 55, 4), e('e', 30, 47, 5), e('f', 60, 75, 6)];
  const ids = (list: { id: string }[]) => list.map((x) => x.id).join('');

  it('a visitor sees the three most alike, soonest first when equal, and none that only touch', () => {
    expect(ids(eventsNearAge(all, here, null))).toBe('cbd');
    expect(ids(eventsNearAge([here, all[1], all[6]], here, null))).toBe('');
  });

  it('a member sees the ones for their own age', () => {
    expect(ids(eventsNearAge(all, here, 33))).toBe('ea');
    expect(ids(eventsNearAge(all, here, 47))).toBe('cde');
  });

  it('only ones they can still book', () => {
    const taken = [here, e('b', 50, 65, 2, { soldOut: true }), e('c', 45, 60, 20, { bookedByMe: true }), e('d', 40, 55, 4, { fullForYou: true }), e('g', 48, 58, 7)];
    expect(ids(eventsNearAge(taken, here, null))).toBe('g');
  });

  it('the day in words', () => {
    const day = (d: string) => dayOrdinal(`2027-03-${d}T08:00:00Z`, 'Sydney');
    expect(['01', '02', '03', '04', '11', '12', '13', '21', '22', '23', '31'].map(day)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '31st']);
    // 10 pm UTC on the 8th is already the 9th in Sydney.
    expect(dayOrdinal('2027-03-08T22:00:00Z', 'Sydney')).toBe('9th');
  });
});

describe('the first sentence of a description, on its card', () => {
  it('stops at the first end, whatever it is', () => {
    expect(firstSentence("Meeting someone new should feel easy. Here it's one table.")).toBe('Meeting someone new should feel easy.');
    expect(firstSentence("Tired of chats that fizzle out before you've even met? Do it the other way round.")).toBe("Tired of chats that fizzle out before you've even met?");
    expect(firstSentence('“Come along!” We said it to everyone.')).toBe('“Come along!”');
  });

  it('goes on over new lines, and writes them as spaces', () => {
    expect(firstSentence("  An easy\nevening  out.\n\nIt's at The Nocturne.")).toBe('An easy evening out.');
  });

  it("isn't stopped by a full stop inside a sentence", () => {
    expect(firstSentence('It costs $49.50 and starts at 7 p.m. as always. Book now.')).toBe('It costs $49.50 and starts at 7 p.m. as always.');
  });

  it('gives all of a text with no end, and nothing for nothing', () => {
    expect(firstSentence('A classic pub in Glebe')).toBe('A classic pub in Glebe');
    expect(firstSentence('Only one sentence.')).toBe('Only one sentence.');
    expect(firstSentence('')).toBe('');
  });
});
