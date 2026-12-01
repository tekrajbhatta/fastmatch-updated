import { describe, it, expect } from 'vitest';
import { pageItems } from '@/lib/pageItems';

/** The Members list's page numbers (Dec 2026): first, last, a few around this page, gaps between. */
describe('page numbers', () => {
  it('around the current page, with the first and last, and gaps', () => {
    expect(pageItems(1, 994)).toEqual([1, 2, 3, 'gap', 994]);
    expect(pageItems(6, 994)).toEqual([1, 'gap', 4, 5, 6, 7, 8, 'gap', 994]);
    expect(pageItems(994, 994)).toEqual([1, 'gap', 992, 993, 994]);
    expect(pageItems(500, 4000, 1)).toEqual([1, 'gap', 499, 500, 501, 'gap', 4000]);
  });

  it('a gap that would hide one page shows it instead', () => {
    expect(pageItems(4, 994)).toEqual([1, 2, 3, 4, 5, 6, 'gap', 994]);
    expect(pageItems(5, 994)).toEqual([1, 2, 3, 4, 5, 6, 7, 'gap', 994]);
  });

  it('a short list shows every page, and nonsense pages are kept in range', () => {
    expect(pageItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(0, 0)).toEqual([1]);
    expect(pageItems(99, 3)).toEqual([1, 2, 3]);
  });
});
