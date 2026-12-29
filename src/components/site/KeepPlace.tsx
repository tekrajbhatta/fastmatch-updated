'use client';

import { useEffect } from 'react';

const PLACE = 'place';

/**
 * Back to a list of events returns to the same place in it.
 *
 * Links to events load their page afresh (`fullLoad`, button.tsx), so Back
 * loads the list again, and a member's list loads again whichever page they
 * come back from. The browser looks for the place while only "Loading…" is
 * there, and stays near the top. So it's kept with the page's spot in the
 * browser's history, like the filters (VisitorEvents.tsx).
 *
 * Put it in the part of the page that loads last.
 */
export default function KeepPlace() {
  useEffect(() => {
    /** What was kept, once: a later visit starts afresh. */
    const take = () => {
      const { [PLACE]: place, ...rest } = window.history.state ?? {};
      if (place !== undefined) window.history.replaceState(rest, '');
      return place;
    };

    const place = take();
    const stop = typeof place === 'number' ? goTo(place) : undefined;

    const leaving = (e: MouseEvent) => {
      // Opened in another tab: this page stays.
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!(e.target instanceof Element && e.target.closest('a[href^="/"]'))) return;
      window.history.replaceState({ ...window.history.state, [PLACE]: Math.round(window.scrollY) }, '');
    };
    // The browser kept the whole page, and shows it as it was.
    const shownAgain = (e: PageTransitionEvent) => { if (e.persisted) take(); };
    // Before Next hears of the click (capture): it moves the history on at once.
    document.addEventListener('click', leaving, true);
    window.addEventListener('pageshow', shownAgain);
    return () => {
      stop?.();
      document.removeEventListener('click', leaving, true);
      window.removeEventListener('pageshow', shownAgain);
    };
  }, []);
  return null;
}

/**
 * Scrolls there, and again while the page is still too short for it (a bar
 * that comes later), until it's reached or the visitor scrolls by themselves.
 */
function goTo(place: number): () => void {
  const byThemselves = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  const go = () => {
    window.scrollTo({ top: place, behavior: 'instant' });
    if (Math.abs(window.scrollY - place) <= 1) stop();
  };
  const growing = new ResizeObserver(go);
  const enough = setTimeout(() => stop(), 5000);
  function stop() {
    clearTimeout(enough);
    growing.disconnect();
    for (const type of byThemselves) window.removeEventListener(type, stop);
  }
  // Safari scrolls once more when everything has loaded, to its own idea of
  // the place (near the top): not this time.
  window.history.scrollRestoration = 'manual';
  const asUsual = () => setTimeout(() => { window.history.scrollRestoration = 'auto'; }, 1000);
  if (document.readyState === 'complete') asUsual();
  else window.addEventListener('load', asUsual, { once: true });

  for (const type of byThemselves) window.addEventListener(type, stop, { passive: true });
  growing.observe(document.body); // Also calls go() at once, after this page is drawn.
  return stop;
}
