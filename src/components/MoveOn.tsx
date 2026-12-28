'use client';

import { useEffect } from 'react';
import Loading from '@/app/loading';

/**
 * Goes on to the page's current address, with a full page load. For links
 * followed inside the site: a redirect thrown once "Loading…" has been sent
 * leaves Next 15 with an empty page.
 */
export default function MoveOn({ to }: { to: string }) {
  useEffect(() => { window.location.replace(to); }, [to]);
  return <Loading />;
}
