import type { Metadata } from 'next';
import Link from 'next/link';
import { DonePage } from '@/components/site/layout';
import { ButtonLink, linkClass } from '@/components/site/button';

export const metadata: Metadata = { title: 'Page not found' };

// Any address the site doesn't have. It used to be Next's plain default page,
// with no header, no footer and no way back.
export default function NotFound() {
  return (
    <DonePage problem title="We couldn't find that page" text="The link may be old, or the page may have moved.">
      <ButtonLink href="/events" block>See all events</ButtonLink>
      <Link href="/" className={`${linkClass} tap-room self-center text-base`}>Go to the home page</Link>
    </DonePage>
  );
}
