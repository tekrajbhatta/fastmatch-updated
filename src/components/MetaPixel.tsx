'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { loadMetaPixel, pixelAllowedOn, trackPageView } from '@/lib/metaPixel';

/**
 * The Meta Pixel (src/lib/metaPixel.ts): loaded on the first page that allows
 * it, with a PageView for it and for each such page opened after it, links
 * followed inside the site included. Nothing at all without a pixel id.
 */
export default function MetaPixel({ pixelId }: { pixelId: string | null }) {
  const pathname = usePathname();
  const counted = useRef<string | null>(null);
  useEffect(() => {
    if (!pixelId || !pathname || !pixelAllowedOn(pathname) || counted.current === pathname) return;
    counted.current = pathname;
    loadMetaPixel(pixelId);
    trackPageView();
  }, [pixelId, pathname]);
  // A page it doesn't run on resets it, so coming back to the last page counts again.
  useEffect(() => { if (pathname && !pixelAllowedOn(pathname)) counted.current = null; }, [pathname]);
  return null;
}
