/**
 * The filters above Upcoming Events (Dec 2026). They work in the browser, on
 * the list the page has already, and offer only the cities, months and event
 * types that are in it.
 *
 * No Prisma import: the page uses it in the browser.
 */

/** What the filters look at in an event. */
export interface FilterableEvent {
  city: string;
  /** Its event type: "Speed dating" */
  type: string;
  /** "2027-02", on the event city's own calendar. */
  month: string;
  ageMin: number;
  ageMax: number;
  /** All the text Search looks through. */
  words: string;
}

/** What the visitor chose. Empty means all. The age is as typed. */
export interface EventFilters { search: string; city: string; age: string; month: string; type: string }
export const NO_FILTERS: EventFilters = { search: '', city: '', age: '', month: '', type: '' };

export type FilterChoices = ReturnType<typeof filterChoices>;

/** What there is to choose from. The months in order, with their year only when the list has the same month twice. */
export function filterChoices(events: FilterableEvent[]) {
  const every = (value: (e: FilterableEvent) => string) => [...new Set(events.map(value))].sort((a, b) => a.localeCompare(b));
  const months = every((e) => e.month).map((value) => ({
    value, name: new Date(`${value}-15T12:00:00Z`).toLocaleDateString('en-AU', { month: 'long', timeZone: 'UTC' }),
  }));
  return {
    cities: every((e) => e.city),
    months: months.map(({ value, name }) => ({ value, label: months.filter((m) => m.name === name).length > 1 ? `${name} ${value.slice(0, 4)}` : name })),
    types: every((e) => e.type),
  };
}

/**
 * The filters that mean something for this list. A city, month or type that
 * isn't in it (from a ?city= link, or chosen before the last such event was
 * over) counts as all, and so does the only one there is.
 */
export function usableFilters(f: EventFilters, { cities, months, types }: FilterChoices): EventFilters {
  const one = (values: string[], wanted: string) => (values.length > 1 && values.find((v) => v.toLowerCase() === wanted.trim().toLowerCase())) || '';
  return { ...f, city: one(cities, f.city), month: one(months.map((m) => m.value), f.month), type: one(types, f.type) };
}

/** The age typed, once it's a whole one: "4" is only the start of "45". */
const typedAge = (age: string): number | null => (/^\d{2,3}$/.test(age.trim()) ? Number(age) : null);

/** How many filters are on. */
export const filtersOn = (f: EventFilters) => [f.search.trim(), f.city, typedAge(f.age) !== null, f.month, f.type].filter(Boolean).length;

/** Lower case, no accents or apostrophes ("The Nag's Head" is found by "nags"), everything else that isn't a letter or number a space. */
const plainWords = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);

/** The events left. Search needs every word typed to start a word of the event's, in any order. An age shows the events that include it. */
export function filterEvents<E extends FilterableEvent>(events: E[], f: EventFilters): E[] {
  const age = typedAge(f.age);
  const typed = plainWords(f.search);
  return events.filter((e) => {
    if ((f.city && e.city !== f.city) || (f.month && e.month !== f.month) || (f.type && e.type !== f.type)) return false;
    if (age !== null && (age < e.ageMin || age > e.ageMax)) return false;
    const words = typed.length ? plainWords(e.words) : [];
    return typed.every((t) => words.some((w) => w.startsWith(t)));
  });
}
