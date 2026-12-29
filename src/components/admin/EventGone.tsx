'use client';

import { Card } from '@/components/ui';
import { ButtonLink } from '@/components/site/button';
import { DonePage } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';

/**
 * In place of one of an event's admin pages: there's no such event (or it
 * isn't in a franchisee's locations), or the site couldn't be reached. They
 * used to say "Loading…" for good.
 */
export default function EventGone({ why }: { why: 'missing' | 'unreachable' }) {
  if (why === 'unreachable') return <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>;
  return (
    <DonePage inside problem title="We couldn't find that event" text="It may have been deleted.">
      <ButtonLink href="/admin/events" block>Back to events</ButtonLink>
    </DonePage>
  );
}
