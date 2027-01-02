'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { EVENT_CARDS_ID } from '@/components/home/HomeEvents';
import { BottomBar } from '@/components/site/layout';

/**
 * The homepage's bar at the bottom of the screen. On a phone it shows only
 * once the event cards have gone up under the header, and hides again when
 * they're back: until then the banner's ticket and the cards offer the same.
 * From 768px it's always there.
 */
export default function HomeBottomBar({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    // The box round all the cards: the age buttons change the cards in it.
    const cards = document.getElementById(EVENT_CARDS_ID);
    if (!cards) { setShown(true); return; }
    // From the phone's header (63px) down to far below the screen, so the cards
    // also count as gone when a link jumps past them.
    const seen = new IntersectionObserver(([e]) => setShown(!e.isIntersecting), { rootMargin: '-63px 0px 1000000px 0px' });
    seen.observe(cards);
    return () => seen.disconnect();
  }, []);
  return <BottomBar shown={shown}>{children}</BottomBar>;
}
