'use client';

import { useEffect } from 'react';

const PLACE = 'place';

/**
 * Back from an event's page returns to the same place in the list.
 *
 * Links to events load their page afresh (`fullLoad`, button.tsx), so Back
 * loads the list again. The browser looks for the place while only
 * "Loading…" is there, and stays near the top. So it's kept with the page's
 * spot in the browser's history, like the filters (VisitorEvents.tsx).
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
      if (!(e.target instanceof Element && e.target.closest('a[href^="/events/"]'))) return;
      window.history.replaceState({ ...window.history.state, [PLACE]: Math.round(window.scrollY) }, '');
    };
    // The browser kept the whole page, and shows it as it was.
    const shownAgain = (e: PageTransitionEvent) => { if (e.persisted) take(); };
    document.addEventListener('click', leaving);
    window.addEventListener('pageshow', shownAgain);
    return () => {
      stop?.();
      document.removeEventListener('click', leaving);
      window.removeEventListener('pageshow', shownAgain);
    };
  }, []);
  return null;
}

/**
 * Scrolls there, and again while the page is still growing (a bar or a photo
 * that comes later), until it's reached or the visitor scrolls by themselves.
 */
function goTo(place: number): () => void {
  const byThemselves = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  const go = () => {
    window.scrollTo({ top: place, behavior: 'instant' });
    if (document.readyState === 'complete' && Math.abs(window.scrollY - place) <= 1) stop();
  };
  const growing = new ResizeObserver(go);
  const enough = setTimeout(() => stop(), 5000);
  function stop() {
    clearTimeout(enough);
    growing.disconnect();
    window.removeEventListener('load', go);
    for (const type of byThemselves) window.removeEventListener(type, stop);
  }
  for (const type of byThemselves) window.addEventListener(type, stop, { passive: true });
  window.addEventListener('load', go);
  growing.observe(document.body); // Also calls go() at once, after this page is drawn.
  return stop;
}
