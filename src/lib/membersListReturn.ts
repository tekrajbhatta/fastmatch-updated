import { memberFilterFromParams, memberFilterToParams } from './memberFilterParams';

/**
 * "Back to members" returns to the Members list as it was left: the same
 * page, filter and sort (Gil, Dec 2026). Each time the list loads, it
 * remembers its address for this browser tab (sessionStorage), and a
 * member's page, "Add member" and "Blast filtered members" link back to it.
 * With nothing remembered (a new tab, or storage blocked) it's the list's
 * first page, as before.
 */
export const MEMBERS_LIST = '/admin/members';
const KEY = 'fm-admin-members-list';

/** Only the Members list's own address (with any query); anything else is its first page. */
function listAddress(address: string | null | undefined): string {
  return address && /^\/admin\/members(\?[^#\s]*)?$/.test(address) ? address : MEMBERS_LIST;
}

/** Called by the list each time it loads. */
export function rememberMembersList(address: string): void {
  try {
    sessionStorage.setItem(KEY, listAddress(address));
  } catch {
    // Storage blocked: "Back to members" goes to the first page.
  }
}

/** Where the list was left in this tab, if anywhere. */
export function savedMembersList(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

const filterOf = (query: string) => memberFilterToParams(memberFilterFromParams(new URLSearchParams(query))).toString();

/**
 * Where "Back to members" goes. `filter` is the blast page's own filter: it
 * returns to the list that was left only if that list had the same filter,
 * otherwise to that filter's first page.
 */
export function backToMembersList(saved: string | null, filter?: string): string {
  const address = listAddress(saved);
  if (filter === undefined) return address;
  if (filterOf(address.split('?')[1] ?? '') === filterOf(filter)) return address;
  return filter ? `${MEMBERS_LIST}?${filter}` : MEMBERS_LIST;
}
