/**
 * "Speed dating for over 40s in Sydney", and a page like it for every ten
 * years of age: where they are and what links to them say (the footer, the
 * homepage, Upcoming Events, the sitemap and the Meta Pixel's list use this).
 * What a page says is in its own file: src/app/speed-dating-over-…s-sydney.
 *
 * No Prisma import: the footer uses it in the browser.
 */
export const AGE_PAGES = ([20, 30, 40, 50, 60] as const).map((from) => ({
  from, label: `Over ${from}s`, path: `/speed-dating-over-${from}s-sydney`,
}));
export type AgePageFrom = (typeof AGE_PAGES)[number]['from'];

/**
 * Whether an event goes on the page for people from this age: in Sydney, and
 * it takes at least half of their ten years, or starts at one of them. So 45
 * to 60 is for the 40s and the 50s, but 27 to 42 isn't for the 40s. The last
 * page has no end.
 */
export function onAgePage(e: { ageMin: number; ageMax: number; city: { name: string } }, from: AgePageFrom): boolean {
  const to = from === 60 ? Infinity : from + 9;
  const shared = Math.min(e.ageMax, to) - Math.max(e.ageMin, from) + 1;
  return e.city.name.trim() === 'Sydney' && (shared >= 5 || (e.ageMin >= from && e.ageMin <= to));
}
