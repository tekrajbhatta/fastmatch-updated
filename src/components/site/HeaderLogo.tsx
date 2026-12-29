import Image from 'next/image';

/**
 * The logo in the header. On a very small phone without its tagline, which
 * can't be read once the logo is narrower than 150px. The link around it says
 * what it is.
 */
export default function HeaderLogo() {
  return (
    <picture>
      <source media="(max-width: 344px)" srcSet="/brand/fastmatch-logo-no-tagline.svg" width={416} height={80} />
      <Image src="/brand/fastmatch-logo.svg" alt="" width={416} height={128} priority className="h-auto w-[min(191.5px,calc(44.2vw-1px))]" />
    </picture>
  );
}
