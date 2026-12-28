import Link from 'next/link';
import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { getCurrentStaff, eventScope, type Staff } from '@/lib/staff';
import { eventLabel } from '@/lib/eventLabel';
import { formatEventWhen, EVENT_TIME_ZONE } from '@/lib/datetime';
import { timeZoneForCity, zoneNote } from '@/lib/timezone';
import { checkInState, endOfEventNight } from '@/lib/eventNight';
import { countOf } from '@/lib/plural';
import { resultsState, RESULTS_SENT_MESSAGE, RESULTS_NOT_ALL_EMAILED_MESSAGE } from '@/lib/eventResults';
import { noMatches } from '@/lib/ratingAudience';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function AdminDashboard() {
  // The admin layout shows anyone who isn't an admin the staff card instead,
  // but this page still runs for them, so it checks for itself before reading
  // anything (the rule in src/app/admin/layout.tsx). Not requireAdminPage:
  // that would turn their staff card into "not found". A franchisee sees
  // their own locations' events.
  const staff = await getCurrentStaff();
  const comingUp = staff ? await comingUpEvents(staff) : [];
  const franchisee = !!staff && !staff.isAdmin;

  return (
    <div>
      <h1 className="mb-1 text-2xl font-extrabold text-ink">{franchisee ? 'Franchise dashboard' : 'Admin dashboard'}</h1>
      <p className="mb-6 text-sm text-ink/60">
        {franchisee
          ? 'Manage your locations’ events, bookings, venues, discount codes and reports.'
          : 'Manage events, blasts, members, venues, discounts, affiliates, franchises, event types, and reports.'}
      </p>

      {/* At the venue, on a phone: tonight's bookings in one tap, not three. */}
      {comingUp.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-extrabold text-ink">Coming up</h2>
          <p className="mb-3 text-sm text-ink/60">Events tonight and in the next two days, with the pages you need at the door.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {comingUp.map((e) => (
              <div key={e.id} className="rounded-xl border border-ink/10 bg-white p-4">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink/50">
                  <span>#{e.number}</span>
                  {/* Results worked out (closed early, on the night): "Closed"
                      rather than "Check-in is open", which stays true until
                      midnight but no longer matters (Gil, 7 Nov). */}
                  {e.noMatches ? (
                    // A day at the races, say: nobody checks in, so no check-in tag.
                    <span className="rounded-full bg-ink/5 px-2 py-0.5 font-bold text-ink/60">No check-in or matches</span>
                  ) : e.results !== 'open' ? (
                    <span className="rounded-full bg-plum/10 px-2 py-0.5 font-bold text-plum">Closed</span>
                  ) : e.checkInOpen && <span className="rounded-full bg-green/15 px-2 py-0.5 font-bold text-green-dark">Check-in is open</span>}
                </div>
                <div className="mt-1 font-bold text-ink">{e.label}</div>
                <div className="text-sm text-ink/60">{e.when} · {e.venue}, {e.city}</div>
                <div className="mt-1 text-sm text-ink">
                  {countOf(e.booked, 'person', 'people')} booked{!e.noMatches && (e.checkInOpen || e.checkedIn > 0) ? ` · ${e.checkedIn} checked in` : ''}
                </div>
                {e.results === 'sent' && <p className="mt-1 text-sm font-bold text-green-dark">{RESULTS_SENT_MESSAGE}</p>}
                {e.results === 'not-all-emailed' && <p className="mt-1 text-sm font-bold text-coral">{RESULTS_NOT_ALL_EMAILED_MESSAGE}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/admin/events/${e.id}/bookings`} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg bg-violet px-3 text-sm font-bold text-white hover:bg-violet-hover">Bookings</Link>
                  {!e.noMatches && (
                    <Link href={`/admin/events/${e.id}/checkin-qr`} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg border border-plum px-3 text-sm font-bold text-plum hover:bg-plum/5">Check-in QR</Link>
                  )}
                  <Link href={`/admin/events/${e.id}`} className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg border border-plum px-3 text-sm font-bold text-plum hover:bg-plum/5">Event page</Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {franchisee ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Same order as their menu (src/components/SiteChrome.tsx). */}
          <DashCard href="/admin/events" title="Events" desc="Create and manage your events, and their bookings" />
          <DashCard href="/admin/social-ads" title="Social Ads" desc="Pictures for Facebook, Instagram, Eventbrite and Meetup" />
          <DashCard href="/admin/members" title="Members" desc="Search the members in your locations" />
          <DashCard href="/admin/venues" title="Venues" desc="The venues in your locations" />
          <DashCard href="/admin/discounts" title="Discount codes" desc="Promo codes for your locations’ events" />
          <DashCard href="/admin/reports" title="Reports" desc="Attendance, revenue, and matches for your locations" />
          <DashCard href="/account" title="My Account" desc="Your password" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Same order as the admin menu (Social Ads isn't in it: the menu is full). */}
          <DashCard href="/admin/events" title="Events" desc="Create and manage events" />
          <DashCard href="/admin/social-ads" title="Social Ads" desc="Pictures for Facebook, Instagram, Eventbrite and Meetup" />
          <DashCard href="/admin/blasts" title="Blasts" desc="Newsletters and SMS campaigns" />
          <DashCard href="/admin/members" title="Members" desc="Search, add, and export members" />
          <DashCard href="/admin/venues" title="Venues" desc="The venue directory used by events and blasts" />
          <DashCard href="/admin/discounts" title="Discount codes" desc="Create and edit promo codes" />
          <DashCard href="/admin/affiliates" title="Affiliates" desc="Partners' promotion codes and their commission" />
          <DashCard href="/admin/franchises" title="Franchises" desc="Franchisees' logins, locations and agreement dates" />
          <DashCard href="/admin/event-types" title="Event Types" desc="The event types offered when creating an event" />
          <DashCard href="/admin/seo" title="SEO" desc="How the public pages show in Google" />
          <DashCard href="/admin/feedback" title="Member Feedback" desc="Everything members have sent from the Feedback page" />
          <DashCard href="/admin/reports" title="Reports" desc="Attendance, revenue, and matches" />
          <DashCard href="/account" title="My Account" desc="Your profile and password" />
        </div>
      )}
    </div>
  );
}

/**
 * Events whose night isn't over yet (it ends at midnight in the event's
 * city) and that start within the next two days, soonest first. Cancelled
 * ones are left out; hidden ones are in (they still go ahead).
 */
async function comingUpEvents(staff: Staff) {
  const now = new Date();
  const events = await prisma.event.findMany({
    where: {
      ...eventScope(staff),
      status: { not: 'CANCELLED' },
      startsAt: { gte: new Date(now.getTime() - 24 * 3600e3), lte: new Date(now.getTime() + 48 * 3600e3) },
    },
    orderBy: { startsAt: 'asc' },
    take: 8,
    include: { theme: true, city: true, venue: true },
  });
  const live = events.filter((e) => now < endOfEventNight(e)).slice(0, 4);
  if (!live.length) return [];
  const counts = await prisma.booking.groupBy({
    by: ['eventId', 'checkedIn'],
    where: { eventId: { in: live.map((e) => e.id) }, status: 'CONFIRMED' },
    _count: { _all: true },
  });
  return live.map((e) => {
    const tz = timeZoneForCity(e.city.name);
    // The event's own clock; "(Perth time)" when that isn't Sydney's.
    const note = zoneNote(e.startsAt, tz, EVENT_TIME_ZONE, e.city.name);
    const mine = counts.filter((c) => c.eventId === e.id);
    return {
      id: e.id,
      number: e.number,
      label: eventLabel(e),
      when: `${formatEventWhen(e.startsAt, tz)}${note ? ` (${note})` : ''}`,
      venue: e.venue.name,
      city: e.city.name,
      booked: mine.reduce((n, c) => n + c._count._all, 0),
      checkedIn: mine.filter((c) => c.checkedIn).reduce((n, c) => n + c._count._all, 0),
      checkInOpen: checkInState(e, now) === 'open',
      results: resultsState(e),
      noMatches: noMatches(e),
    };
  });
}

function DashCard({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link href={href} className="block rounded-xl border border-ink/10 bg-white p-5 hover:border-green">
      <h2 className="font-extrabold text-plum">{title}</h2>
      <p className="mt-1 text-sm text-ink/60">{desc}</p>
    </Link>
  );
}
