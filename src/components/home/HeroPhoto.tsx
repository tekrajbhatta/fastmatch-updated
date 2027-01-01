'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The photo at the top of the homepage: the next paid event's own (Gil, 1
 * January 2027), so it changes by itself as events come and go. `children` is the
 * site's own photo, for when there's no event with one, or it won't load.
 */
export default function HeroPhoto({ photo, className, children }: { photo: { src: string; alt: string } | null; className: string; children: ReactNode }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = photo?.src;
  // One that failed before this script was running told nobody: ask for it
  // again, so onError hears about it.
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (src && img.current?.complete && !img.current.naturalWidth) img.current.src = src;
  }, [src]);
  if (!photo || photo.src === failedSrc) return children;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={img} src={photo.src} alt={photo.alt} fetchPriority="high" onError={() => setFailedSrc(photo.src)} className={`bg-plum object-[50%_30%] ${className}`} />
  );
}
