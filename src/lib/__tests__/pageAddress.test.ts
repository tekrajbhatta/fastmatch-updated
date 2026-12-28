import { describe, it, expect } from 'vitest';
import { readdirSync } from 'fs';
import path from 'path';
import { isPageAt } from '@/lib/pageAddress';

/** Is the page being drawn the one at the address? (src/components/StalePageGuard.tsx) */

const APP = path.join(__dirname, '../../app');
/** The folders of every page, "events/[eventId]/booked". */
const pages = (dir = ''): string[] =>
  readdirSync(path.join(APP, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? pages(path.join(dir, f.name)) : f.name === 'page.tsx' ? [dir] : []));

describe('a page and its address', () => {
  it('belong together on every page of the site', () => {
    const all = pages();
    expect(all.length).toBeGreaterThan(50);
    for (const page of all) {
      // Folders with a special meaning would need this rule looked at again.
      expect(page, page).not.toMatch(/(^|\/)(@|\[\[?\.\.\.|\(\.)/);
      const folders = page.split('/').filter(Boolean).map((f) => f.replace(/^\[.*\]$/, 'speed-dating-29-to-45-sydney-52'));
      expect(isPageAt(folders, `/${folders.filter((f) => !f.startsWith('(')).join('/')}`), page).toBe(true);
    }
  });

  it('don\'t when the answer for another page comes late', () => {
    expect(isPageAt(['contact'], '/')).toBe(false);
    expect(isPageAt([], '/contact')).toBe(false);
    expect(isPageAt(['events'], '/events/speed-dating-29-to-45-sydney-52')).toBe(false);
    expect(isPageAt(['events', 'speed-dating-50-to-65-sydney-40'], '/events/speed-dating-29-to-45-sydney-52')).toBe(false);
    expect(isPageAt(['admin', 'members'], '/admin/events')).toBe(false);
  });

  it('do however the address is written, and for a page not found', () => {
    expect(isPageAt([], '/')).toBe(true);
    expect(isPageAt(['contact'], '/contact/')).toBe(true);
    expect(isPageAt(['events', 'caf%C3%A9%20night'], '/events/caf%c3%a9%20night')).toBe(true);
    expect(isPageAt(['events', '100%'], '/events/100%')).toBe(true);
    expect(isPageAt(['(visitors)', 'contact'], '/contact')).toBe(true);
    expect(isPageAt(['/_not-found'], '/nope')).toBe(true);
  });
});
