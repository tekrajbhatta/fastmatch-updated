import Link from 'next/link';
import type { Metadata } from 'next';
import { Icon, type IconName } from '@/components/Icon';
import { ButtonLink } from '@/components/site/button';
import DateTile from '@/components/site/DateTile';
import { Badge, TitleRow } from '@/components/ui';
import { prisma } from '@/lib/prisma';
import { getCurrentStaff, eventScope, type Staff } from '@/lib/staff';
import { eventDateParts } from '@/lib/eventDisplay';
import { eventLabel } from '@/lib/eventLabel';
import { formatEventWhen, EVENT_TIME_ZONE } from '@/lib/datetime';
import { timeZoneForCity, zoneNote } from '@/lib/timezone';
import { checkInState, endOfEventNight } from '@/lib/eventNight';
import { countOf } from '@/lib/plural';
import { resultsState, RESULTS_SENT_MESSAGE, RESULTS_NOT_ALL_EMAILED_MESSAGE } from '@/lib/eventResults';
import { noMatches } from '@/lib/ratingAudience';

export const metadata: Metadata = { title: 'Dashboard' };

interface LinkGroup { title: string; links: { href: string; icon: IconName; title: string; desc: string }[] }

/** Gil's links. Social Ads isn't in the menu: that one is full. */
const GIL_LINKS: LinkGroup[] = [
  {
    title: 'Events',
    links: [
      { href: '/admin/events', icon: 'calendar', title: 'Events', desc: 'Create and manage events' },
      { href: '/admin/event-types', icon: 'list', title: 'Event Types', desc: 'The event types offered when creating an event' },
      { href: '/admin/venues', icon: 'store', title: 'Venues', desc: 'The venue directory used by events and blasts' },
      { href: '/admin/reports', icon: 'chart', title: 'Reports', desc: 'Attendance, revenue, and matches' },
    ],
  },
  {
    title: 'Members',
    links: [
      { href: '/admin/members', icon: 'users', title: 'Members', desc: 'Search, add, and export members' },
      { href: '/admin/blasts', icon: 'send', title: 'Blasts', desc: 'Newsletters and SMS campaigns' },
      { href: '/admin/feedback', icon: 'chat', title: 'Member Feedback', desc: 'Everything members have sent from the Feedback page' },
    ],
  },
  {
    title: 'Promotion',
    links: [
      { href: '/admin/social-ads', icon: 'image', title: 'Social Ads', desc: 'Pictures for Facebook, Instagram, Eventbrite and Meetup' },
      { href: '/admin/discounts', icon: 'tag', title: 'Discount codes', desc: 'Create and edit promo codes' },
      { href: '/admin/seo', icon: 'search', title: 'SEO', desc: 'How the public pages show in Google' },
    ],
  },
  {
    title: 'Partners and account',
    links: [
      { href: '/admin/affiliates', icon: 'link', title: 'Affiliates', desc: 'Partners’ promotion codes and their commission' },
      { href: '/admin/franchises', icon: 'globe', title: 'Franchises', desc: 'Franchisees’ logins, locations and agreement dates' },
      { href: '/account', icon: 'user', title: 'My Account', desc: 'Your profile and password' },
    ],
  },
];

/** A franchisee's: their part of the admin (src/lib/staff.ts), in the same groups. */
const FRANCHISEE_LINKS: LinkGroup[] = [
  {
    title: 'Events',
    links: [
      { href: '/admin/events', icon: 'calendar', title: 'Events', desc: 'Create and manage your events, and their bookings' },
      { href: '/admin/venues', icon: 'store', title: 'Venues', desc: 'The venues in your locations' },
      { href: '/admin/reports', icon: 'chart', title: 'Reports', desc: 'Attendance, revenue, and matches for your locations' },
    ],
  },
  { title: 'Members', links: [{ href: '/admin/members', icon: 'users', title: 'Members', desc: 'Search the members in your locations' }] },
  {
    title: 'Promotion',
    links: [
      { href: '/admin/social-ads', icon: 'image', title: 'Social Ads', desc: 'Pictures for Facebook, Instagram, Eventbrite and Meetup' },
      { href: '/admin/discounts', icon: 'tag', title: 'Discount codes', desc: 'Promo codes for your locations’ events' },
    ],
  },
  { title: 'Account', links: [{ href: '/account', icon: 'user', title: 'My Account', desc: 'Your password' }] },
];

const GROUP_TITLE = 'font-extrabold uppercase leading-tight tracking-[0.07em] text-violet';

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
    <div className="flex flex-col gap-6">
      <TitleRow
        title={franchisee ? 'Franchise dashboard' : 'Admin dashboard'}
        help={franchisee
          ? 'Manage your locations’ events, bookings, venues, discount codes and reports.'
          : 'Manage events, members, promotions, partners and reports.'}
      >
        {/* Blasts are Gil's alone. */}
        {!franchisee && (
          <ButtonLink href="/admin/blasts/new" variant="secondary" size="card"><Icon name="send" size={19} className="max-sm:hidden" />Create a new blast</ButtonLink>
        )}
        <ButtonLink href="/admin/events/new" size="card"><Icon name="plus" size={19} strokeWidth={2.3} className="max-sm:hidden" />New event</ButtonLink>
      </TitleRow>

      {/* At the venue, on a phone: tonight's bookings in one tap, not three. */}
      {comingUp.length > 0 && (
        <section aria-labelledby="coming-up" className="flex flex-col gap-3.5 pb-2">
          <div className="flex flex-col gap-1">
            <h2 id="coming-up" className={GROUP_TITLE}>Coming up</h2>
            <p className="leading-normal text-ink-soft">Events today and in the next two days, with the pages you need at the door.</p>
          </div>
          <ul className="flex flex-col gap-3.5">
            {comingUp.map((e) => <ComingUp key={e.id} event={e} />)}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] items-start gap-6">
        {(franchisee ? FRANCHISEE_LINKS : GIL_LINKS).map((group) => (
          <section key={group.title} className="flex flex-col gap-3.5">
            <h2 className={GROUP_TITLE}>{group.title}</h2>
            <ul className="flex flex-col gap-3.5">
              {group.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover-card flex items-start gap-4 rounded-admin border border-line bg-white p-5 shadow-flat focus-ring sm:min-h-[126px]">
                    <span aria-hidden="true" className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-lilac text-violet"><Icon name={l.icon} size={24} strokeWidth={1.9} /></span>
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-[19px] font-extrabold leading-[1.3] tracking-[-0.006em] text-ink">{l.title}</span>
                      <span className="leading-[1.45] text-ink-soft">{l.desc}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** One event on now or soon: how it stands, who's booked, and the pages needed at the door. */
function ComingUp({ event: e }: { event: Awaited<ReturnType<typeof comingUpEvents>>[number] }) {
  // The same three links for every event: whose they are, for a screen reader.
  const whose = <span className="sr-only">, event #{e.number}</span>;
  return (
    <li className="flex flex-col gap-x-6 gap-y-4 rounded-admin border border-line bg-white p-5 shadow-flat lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-5">
        <div className="max-sm:hidden"><DateTile {...e.date} /></div>
        <div className="flex min-w-0 flex-col gap-1 break-words">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h3 className="min-w-0 text-h2-admin text-ink">{e.label}</h3>
            {/* Results worked out (closed early, on the night): "Closed"
                rather than "Check-in is open", which stays true until
                midnight but no longer matters (Gil, 7 Nov). */}
            {e.noMatches ? (
              // A day at the races, say: nobody checks in, so no check-in tag.
              <Badge tone="muted">No check-in or matches</Badge>
            ) : e.results !== 'open' ? (
              <Badge tone="plum"><Icon name="lock" size={16} strokeWidth={2.2} />Closed</Badge>
            ) : e.checkInOpen && <Badge><Icon name="check" size={16} strokeWidth={2.6} />Check-in is open</Badge>}
          </div>
          <p className="leading-[1.45] text-ink-soft">
            #{e.number} · {e.when}<span className="max-sm:hidden"> · </span><br className="sm:hidden" />{e.venue}, {e.city}
          </p>
          <p className="font-bold leading-[1.45] text-ink">
            {countOf(e.booked, 'person', 'people')} booked{!e.noMatches && (e.checkInOpen || e.checkedIn > 0) ? ` · ${e.checkedIn} checked in` : ''}
          </p>
          {e.results === 'sent' && <Outcome icon="check" className="text-moss">{RESULTS_SENT_MESSAGE}</Outcome>}
          {e.results === 'not-all-emailed' && <Outcome icon="alert" className="text-error">{RESULTS_NOT_ALL_EMAILED_MESSAGE}</Outcome>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 max-sm:[&>*]:!px-2 sm:flex sm:flex-none sm:max-lg:pl-[86px]">
        <ButtonLink href={`/admin/events/${e.id}/bookings`} variant="helper" size="card" className={e.noMatches ? '' : 'max-sm:col-span-2'}>Bookings{whose}</ButtonLink>
        {!e.noMatches && <ButtonLink href={`/admin/events/${e.id}/checkin-qr`} variant="secondary" size="card">Check-in QR{whose}</ButtonLink>}
        <ButtonLink href={`/admin/events/${e.id}`} variant="secondary" size="card">Event page{whose}</ButtonLink>
      </div>
    </li>
  );
}

/** How its results stand, once it's closed. */
function Outcome({ icon, className, children }: { icon: IconName; className: string; children: string }) {
  return <p className={`flex items-start gap-1.5 font-bold leading-[1.45] ${className}`}><Icon name={icon} size={18} strokeWidth={2.4} className="mt-0.5" />{children}</p>;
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
      date: eventDateParts(e.startsAt, e.city.name),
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
