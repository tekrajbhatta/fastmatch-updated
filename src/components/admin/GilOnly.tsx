import Link from 'next/link';
import { getCurrentStaff } from '@/lib/staff';
import { DonePage } from '@/components/site/layout';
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
    <DonePage
      inside
      title="This page is for FastMatch head office"
      text="It isn't part of the franchise admin. Everything for your locations is in the menu above."
    >
      <ButtonLink href="/admin" block>Dashboard</ButtonLink>
      <Link href="/admin/events" className={`${linkClass} tap-room self-center text-base`}>Events</Link>
    </DonePage>
  );
}
