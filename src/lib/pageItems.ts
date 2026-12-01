/**
 * Which page numbers a list's pagination shows (the admin's Members list):
 * the first and last pages, and `around` pages either side of the current
 * one, with a gap ("…") wherever pages are left out. A gap that would hide a
 * single page shows that page instead.
 *
 * No imports: browser code.
 */
export type PageItem = number | 'gap';

export function pageItems(page: number, totalPages: number, around = 2): PageItem[] {
  const total = Math.max(1, Math.floor(totalPages) || 1);
  const current = Math.min(Math.max(1, Math.floor(page) || 1), total);
  const shown = new Set<number>([1, total]);
  for (let p = current - around; p <= current + around; p++) if (p >= 1 && p <= total) shown.add(p);
  const sorted = [...shown].sort((a, b) => a - b);
  const items: PageItem[] = [];
  sorted.forEach((p, i) => {
    const step = i === 0 ? 1 : p - sorted[i - 1];
    if (step === 2) items.push(p - 1);
    else if (step > 2) items.push('gap');
    items.push(p);
  });
  return items;
}
