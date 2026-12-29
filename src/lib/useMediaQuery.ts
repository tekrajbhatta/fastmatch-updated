'use client';

import { useEffect, useState } from 'react';

/**
 * Is the screen narrower than this many pixels? Lists that are tables on a
 * computer show as cards where the table doesn't fit (bookings, events,
 * members, venues): its last columns (Status, Edit, Manage) sat off the side
 * of the screen.
 *
 * One layout is drawn at a time, never both: false until the page is running
 * in the browser, which is before these lists have loaded their rows.
 */
export function useNarrowerThan(width: number): boolean {
  const [narrower, setNarrower] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${width - 1}px)`);
    const update = () => setNarrower(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [width]);
  return narrower;
}

/** Narrower than a tablet. */
export const useIsPhone = () => useNarrowerThan(768);
