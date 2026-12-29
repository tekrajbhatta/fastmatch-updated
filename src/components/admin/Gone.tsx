'use client';

import { Card } from '@/components/ui';
import { ButtonLink } from '@/components/site/button';
import { DonePage } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';

const LISTS = {
  event: { href: '/admin/events', label: 'Back to events' },
  blast: { href: '/admin/blasts', label: 'Back to blasts' },
};

/**
 * In place of an admin page about one event or one blast: there's no such
 * thing (or it isn't in a franchisee's locations), or the site couldn't be
 * reached. They used to say "Loading…" for good.
 */
export default function Gone({ why, what = 'event' }: { why: 'missing' | 'unreachable'; what?: keyof typeof LISTS }) {
  if (why === 'unreachable') return <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>;
  return (
    <DonePage inside problem title={`We couldn't find that ${what}`} text="It may have been deleted.">
      <ButtonLink href={LISTS[what].href} block>{LISTS[what].label}</ButtonLink>
    </DonePage>
  );
}
