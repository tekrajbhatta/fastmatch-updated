import { describe, it, expect } from 'vitest';
import { AGE_PAGES, onAgePage } from '@/lib/agePages';

/** The pages for over 20s to over 60s: which events each one lists. */
const pagesFor = (ageMin: number, ageMax: number, city = 'Sydney') => AGE_PAGES.filter((p) => onAgePage({ ageMin, ageMax, city: { name: city } }, p.from)).map((p) => p.from);

describe('the age pages', () => {
  it('have an address and a name each', () => {
    expect(AGE_PAGES.map((p) => p.label)).toEqual(['Over 20s', 'Over 30s', 'Over 40s', 'Over 50s', 'Over 60s']);
    // The one that was there before (Google knows it) keeps its address.
    expect(AGE_PAGES.map((p) => p.path)).toContain('/speed-dating-over-40s-sydney');
  });

  it('list an event for the ages it suits', () => {
    expect(pagesFor(27, 42)).toEqual([20, 30]);
    expect(pagesFor(30, 45)).toEqual([30, 40]);
    expect(pagesFor(35, 49)).toEqual([30, 40]);
    expect(pagesFor(40, 60)).toEqual([40, 50]);
    expect(pagesFor(45, 60)).toEqual([40, 50]);
    expect(pagesFor(50, 65)).toEqual([50, 60]);
  });

  it('leave none out: every event from 20 up is on one of them, and one for everybody is on all', () => {
    for (let from = 20; from <= 80; from++) for (const width of [0, 4, 10, 15, 30]) expect(pagesFor(from, from + width).length, `${from} to ${from + width}`).toBeGreaterThan(0);
    expect(pagesFor(18, 99)).toEqual([20, 30, 40, 50, 60]);
    expect(pagesFor(70, 85)).toEqual([60]);
  });

  it('are about Sydney', () => {
    expect(pagesFor(40, 55, 'Melbourne')).toEqual([]);
    expect(pagesFor(40, 55, ' Sydney ')).toEqual([40, 50]);
  });
});
