import Image from 'next/image';

/**
 * The logo in the header: 140px wide on a phone, 165px from 768px (the user,
 * 2 January 2027). On a very small phone without its tagline. The link around
 * it says what it is.
 */
export default function HeaderLogo() {
  return (
    <picture>
      <source media="(max-width: 344px)" srcSet="/brand/fastmatch-logo-no-tagline.png" width={448} height={94} />
      <Image src="/logo.png" alt="" width={208} height={64} priority className="h-auto w-[min(140px,calc(44.2vw-1px))] md:w-[165px]" />
    </picture>
  );
}
