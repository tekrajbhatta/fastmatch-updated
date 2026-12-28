/** Without %20 and the like, or as it is when that can't be read. */
const plain = (s: string) => {
  try { return decodeURIComponent(s); } catch { return s; }
};

/**
 * Whether a page is the one at this address. `folders` are the page's folders
 * under src/app, its [id] ones filled in (Next's useSelectedLayoutSegments):
 * ['events', 'speed-dating-29-to-45-sydney-52'] for that event's page, none
 * for the homepage. A (group) folder is never part of an address, and "Page
 * not found" can be at any.
 */
export function isPageAt(folders: string[], address: string): boolean {
  if (folders[0] === '/_not-found') return true;
  const page = folders.filter((f) => !/^\(.*\)$/.test(f)).join('/');
  return plain(page) === plain(address.replace(/^\/|\/$/g, ''));
}
