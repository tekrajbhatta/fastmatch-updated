'use client';

import { use, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams, useSelectedLayoutSegments } from 'next/navigation';
import { isPageAt } from '@/lib/pageAddress';

const never = new Promise<never>(() => {});
// The first page comes from the server, so it's always the right one.
let started = false;
let fixing = false;
let tries = 0;

/**
 * Keeps a page the visitor has already left from showing up later.
 *
 * Next 15 opens a link at once with "Loading…", then asks the server for the
 * page. When its answer comes, the router puts it on screen without checking
 * that the visitor is still waiting for it. So someone on a slow phone who
 * went back too early got the page they had left at the address they went
 * back to; and who tapped two events, the first one at the second's address.
 *
 * Here the page about to be drawn is compared with the address. If they don't
 * belong together, that drawing never finishes (what's on screen stays, with
 * anything typed in it), and the router is told again where the visitor is.
 *
 * Next 16 makes the check itself: once the site is on it, delete this file
 * and pageAddress.ts.
 */
export default function StalePageGuard() {
  const router = useRouter();
  const address = usePathname();
  const query = useSearchParams().toString();
  const right = isPageAt(useSelectedLayoutSegments(), address);

  // After every page that does get drawn.
  useEffect(() => { started = true; tries = 0; });

  if (started && !right) {
    if (!fixing) {
      fixing = true;
      queueMicrotask(() => {
        fixing = false;
        const url = query ? `${address}?${query}` : address;
        // Never round and round: after a few tries, a full page load.
        if (++tries > 3) window.location.assign(url);
        // They're at this address already (they went back). The browser keeps the right page with it: have the router read that again.
        else if (window.location.pathname === address) window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
        // They're on their way to it (they followed a second link).
        else router.push(url);
      });
    }
    use(never);
  }
  return null;
}
