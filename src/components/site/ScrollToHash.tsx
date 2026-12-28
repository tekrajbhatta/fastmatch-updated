'use client';

import { useEffect } from 'react';

/**
 * Goes to the part of the page named in the address (/#how-it-works), for
 * someone who followed the link from another page. Next.js looks for it while
 * loading.tsx is still showing, doesn't find it, and stays at the top. Put
 * this in the page itself, so it runs once the page is in.
 */
export default function ScrollToHash() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    // A frame later, so the browser's Back button goes first. If it has
    // already moved the page, leave it there.
    const frame = requestAnimationFrame(() => {
      if (window.scrollY === 0) document.getElementById(id)?.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return null;
}
