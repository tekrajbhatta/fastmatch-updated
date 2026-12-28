import Link from 'next/link';
import { getCurrentStaff } from '@/lib/staff';
import { MessagePage } from '@/components/site/layout';
import { ButtonLink, linkClass } from '@/components/site/button';

/**
 * For the admin sections that stay Gil's (Blasts, Affiliates, Franchises,
 * Event Types, Member Feedback, editing members, an event's matches): a
 * franchisee who finds their address sees this instead. Like the admin
 * layout's card, it isn't the lock: their API routes are Gil's only
 * (requireAdmin).
 */
export default async function GilOnly({ children }: { children: React.ReactNode }) {
  const staff = await getCurrentStaff();
  if (!staff || staff.isAdmin) return children;
  return (
    <MessagePage>
      <h1 className="text-panel text-balance text-ink">This page is for FastMatch head office</h1>
      <p className="text-base text-ink-soft">It isn&apos;t part of the franchise admin. Everything for your locations is in the menu above.</p>
      <ButtonLink href="/admin" block>Dashboard</ButtonLink>
      <Link href="/admin/events" className={`${linkClass} self-center text-base`}>Events</Link>
    </MessagePage>
  );
}
