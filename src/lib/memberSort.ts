import type { Prisma } from '@prisma/client';
import { wallTimeIn } from './zonedTime';

/**
 * Sorting the admin's Members list by member activity (Gil, Dec 2026): last
 * login or last change of their own details (src/lib/memberActivity.ts).
 * Kept in the list's query string ("sort=lastLogin&dir=desc") so the CSV
 * export comes out in the same order as the screen.
 *
 * No Prisma values imported (types only): the page uses it in the browser.
 */
export const MEMBER_SORT_KEYS = ['lastLogin', 'profileUpdated'] as const;
export type MemberSortKey = (typeof MEMBER_SORT_KEYS)[number];
export interface MemberSort { by: MemberSortKey; dir: 'asc' | 'desc' }

export const MEMBER_SORT_LABELS: Record<MemberSortKey, string> = {
  lastLogin: 'Last login',
  profileUpdated: 'Profile updated',
};

const FIELD: Record<MemberSortKey, 'lastLoginAt' | 'profileUpdatedAt'> = {
  lastLogin: 'lastLoginAt',
  profileUpdated: 'profileUpdatedAt',
};

/** The sort in a query string; null for the usual order (newest members first). */
export function memberSortFromParams(params: URLSearchParams): MemberSort | null {
  const by = params.get('sort');
  if (!by || !(MEMBER_SORT_KEYS as readonly string[]).includes(by)) return null;
  return { by: by as MemberSortKey, dir: params.get('dir') === 'asc' ? 'asc' : 'desc' };
}

/** A query string with this sort in it (or taken out, for null). */
export function withMemberSort(query: string, sort: MemberSort | null): string {
  const params = new URLSearchParams(query);
  params.delete('sort');
  params.delete('dir');
  if (sort) {
    params.set('sort', sort.by);
    params.set('dir', sort.dir);
  }
  return params.toString();
}

/** Clicking a column heading: latest first, then earliest first, then back to the usual order. */
export function nextMemberSort(current: MemberSort | null, by: MemberSortKey): MemberSort | null {
  if (!current || current.by !== by) return { by, dir: 'desc' };
  return current.dir === 'desc' ? { by, dir: 'asc' } : null;
}

/**
 * The database order. Members who never logged in (or never changed their
 * details) come last either way. Then newest members first, and the id, so
 * pages don't overlap where the times are the same.
 */
export function memberOrderBy(sort: MemberSort | null): Prisma.MemberOrderByWithRelationInput[] {
  if (!sort) return [{ createdAt: 'desc' }];
  const field = FIELD[sort.by];
  // MySQL puts empty dates last when sorting latest first; earliest first needs telling.
  const first: Prisma.MemberOrderByWithRelationInput = sort.dir === 'desc' ? { [field]: 'desc' } : { [field]: { sort: 'asc', nulls: 'last' } };
  return [first, { createdAt: 'desc' }, { id: 'asc' }];
}

/** "1 Dec 2026, 9:15 am" on Sydney's clock (FastMatch's own), or "Never". */
export function activityTime(at: Date | string | null | undefined, timeZone: string): string {
  if (!at) return 'Never';
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone });
}

/** "2026-12-01 09:15" on Sydney's clock, for the CSV export; empty for never. */
export function activityTimeCsv(at: Date | null | undefined, timeZone: string): string {
  return at ? wallTimeIn(at, timeZone).replace('T', ' ') : '';
}
