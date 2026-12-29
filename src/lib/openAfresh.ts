/**
 * Opens the next page with a full load, for the admin: after a save, a copy
 * or a delete. Next's own router.push now and then doesn't open it (React
 * 19.2 can miss that the next page is ready; after deleting a member, 1 time
 * in 24), and the page stays as if nothing had been saved.
 *
 * Leave the button busy when calling it: the page is still there for a
 * moment, and a second press would save twice.
 */
export function openAfresh(url: string) {
  // Back can bring this page as it was left, its button still turning: load it again.
  window.addEventListener('pageshow', (e) => { if (e.persisted) window.location.reload(); });
  window.location.assign(url);
}
