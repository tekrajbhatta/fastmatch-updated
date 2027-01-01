'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import type { VenuePicture } from '@/lib/venuePictures';

/**
 * The picture on a venue's card on the homepage: above its words on a phone or
 * a tablet, beside them on a desktop. A photo fills the box, and a logo shows
 * whole on white. With neither, or one that won't load: the venue's icon.
 */
export default function VenuePhoto({ picture, alt, focus, icon }: {
  picture?: VenuePicture | null;
  alt: string;
  /** An object-position class that keeps the sign in the photo in view. */
  focus: string;
  icon: IconName;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = picture?.src;
  // One that failed before this script was running told nobody: ask for it
  // again, so onError hears about it.
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (src && img.current?.complete && !img.current.naturalWidth) img.current.src = src;
  }, [src]);
  return (
    <div className="relative aspect-[2/1] w-full flex-none bg-lilac desk:aspect-square desk:w-[236px]">
      {picture && picture.src !== failedSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img}
          src={picture.src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(picture.src)}
          className={`absolute inset-0 h-full w-full ${picture.isLogo ? 'bg-white object-contain p-6' : `object-cover ${focus}`}`}
        />
      ) : (
        <span className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full bg-lime text-plum"><Icon name={icon} size={26} /></span>
      )}
    </div>
  );
}
