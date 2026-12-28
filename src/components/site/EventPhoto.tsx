'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * The large photo on an event's page, with what's written on it (`children`)
 * along its lower edge. One that won't load leaves a plain plum panel, as on
 * the event's card. `fill`: as tall as the price panel beside it.
 */
export default function EventPhoto({ src, alt, fill, children }: { src: string; alt: string; fill: boolean; children: ReactNode }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  // One that failed before this script was running told nobody: ask for it
  // again, so onError hears about it.
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (img.current?.complete && !img.current.naturalWidth) img.current.src = src;
  }, [src]);
  return (
    <div className={`relative mt-2 aspect-[16/10] overflow-hidden rounded-panel bg-plum bg-glow-plum ${fill ? 'min-[1080px]:aspect-auto min-[1080px]:min-h-[380px] min-[1080px]:flex-auto' : ''}`}>
      {src !== failedSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={src} alt={alt} onError={() => setFailedSrc(src)} className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className="absolute inset-x-3.5 bottom-3.5 flex flex-wrap-reverse items-center justify-between gap-1.5 text-base leading-none max-[359px]:text-sm md:inset-x-[18px] md:bottom-[18px]">{children}</div>
    </div>
  );
}
