/**
 * Runs `fn` once the page is really being shown. A page the browser opened in
 * the background ahead of time (Chrome "prerenders" addresses it expects
 * you to visit, running their code) waits until it's actually opened.
 *
 * No imports: browser code (the event page counts a view with it,
 * src/lib/eventViews.ts).
 */
export function whenShown(doc: Pick<Document, 'addEventListener'> & { prerendering?: boolean }, fn: () => void): void {
  if (doc.prerendering) doc.addEventListener('prerenderingchange', () => fn(), { once: true });
  else fn();
}
