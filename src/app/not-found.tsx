import type { Metadata } from 'next';
import Link from 'next/link';
import { MessagePage } from '@/components/site/layout';
import { ButtonLink, linkClass } from '@/components/site/button';

export const metadata: Metadata = { title: 'Page not found' };

// Any address the site doesn't have. It used to be Next's plain default page,
// with no header, no footer and no way back.
export default function NotFound() {
  return (
    <MessagePage>
      <p className="text-[56px] font-extrabold leading-none tracking-[-0.035em] text-violet">404</p>
      <h1 className="text-panel text-balance text-ink">We couldn&apos;t find that page</h1>
      <p className="text-base text-ink-soft">The link may be old, or the page may have moved.</p>
      <ButtonLink href="/events" block>See upcoming events</ButtonLink>
      <Link href="/" className={`${linkClass} self-center text-base`}>Go to the home page</Link>
    </MessagePage>
  );
}
