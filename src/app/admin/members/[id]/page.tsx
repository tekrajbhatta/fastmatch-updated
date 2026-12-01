'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, Badge, Button, Field, Input, Select, Loader, BackLink } from '@/components/ui';
import { venueLine } from '@/lib/venue';
import { calculateAge } from '@/lib/age';
import { timeZoneForCity } from '@/lib/timezone';
import { attendedBooking } from '@/lib/attended';
import { formatPrice } from '@/lib/price';
import { AU_MOBILE_MESSAGE } from '@/lib/mobile';
import { bookingStatusLabel } from '@/lib/paymentMethod';
import { latestAdultDateOfBirth } from '@/lib/age';
import { hasStripePayment } from '@/lib/stripePayment';
import { activityTime } from '@/lib/memberSort';
import { EVENT_TIME_ZONE } from '@/lib/datetime';
import { backToMembersList, savedMembersList, MEMBERS_LIST } from '@/lib/membersListReturn';

interface Booking {
  id: string; badge: number; status: string; paidAmount: string; checkedIn: boolean;
  paymentMethod: string | null; stripePaymentIntentId: string | null; confirmedAt: string | null;
  // For a friend's place: how the member who brought them paid.
  bookedBy: { paymentMethod: string | null; stripePaymentIntentId: string | null; confirmedAt: string | null } | null;
  event: { id: string; name: string; startsAt: string; status: string; venue: { name: string; address: string | null }; city?: { name: string } };
}
interface MemberDetail {
  id: string; name: string; email: string; mobile: string; gender: string;
  dateOfBirth: string; createdAt: string; agreedTerms: boolean; agreedTermsAt: string | null; cityId: string | null;
  // Empty for some members imported from the old site.
  city: { name: string } | null;
  // Gil (Q15): shown, and changeable here (all but admin access).
  contactMethod: string; marketingOptIn: boolean; emailBounced: boolean; bounceReason: string | null;
  // The email check (Nov 2026): held back from blasts when it couldn't confirm the address.
  emailHeldBack: boolean; emailCheck: string | null;
  // Member activity (src/lib/memberActivity.ts).
  lastLoginAt: string | null; profileUpdatedAt: string | null;
  // Event pages they opened while logged in (src/lib/eventViews.ts), latest first, and how many in all.
  eventViews: {
    eventId: string; firstViewedAt: string; lastViewedAt: string; viewCount: number;
    event: { id: string; name: string; startsAt: string; venue: { name: string; address: string | null }; city: { name: string } | null };
  }[];
  // Links they clicked in blast emails (src/lib/blastLinks.ts), latest first.
  blastClicks: { linkId: string; clickCount: number; firstClickedAt: string; lastClickedAt: string; blast: { id: string; title: string }; link: string }[];
  _count: { eventViews: number; blastClicks: number };
  emailVerified: boolean; mobileVerified: boolean; isAdmin: boolean; awaitingPasswordSetup: boolean; passwordSetByAdmin: boolean;
  bookings: Booking[];
  matches: { id: string; result: string; memberAId: string; memberBId: string }[];
}
interface City { id: string; name: string; }

export default function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [member, setMember] = useState<MemberDetail | null>(null);
  const [cities, setCities] = useState<City[]>([]);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', mobile: '', gender: 'MALE', dateOfBirth: '', cityId: '',
    contactMethod: 'EMAIL_AND_SMS', marketingOptIn: false, emailBounced: false, emailHeldBack: false, emailVerified: false, mobileVerified: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Two-step delete: the first click only arms the confirmation panel, which
  // spells out exactly what will be destroyed. A single misclick on a row
  // that has paid bookings behind it should never be enough.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // "Back to members" (and after a delete): the list as it was left, same
  // page, filter and sort (src/lib/membersListReturn.ts).
  const [backHref, setBackHref] = useState(MEMBERS_LIST);
  useEffect(() => { setBackHref(backToMembersList(savedMembersList())); }, []);

  useEffect(() => {
    fetch(`/api/admin/members/${id}`).then((r) => r.json()).then(setMember);
    fetch('/api/cities').then((r) => r.json()).then(setCities);
  }, [id]);

  function startEditing() {
    if (!member) return;
    setError(null);
    setSaved(false);
    setForm({
      name: member.name,
      email: member.email,
      mobile: member.mobile,
      gender: member.gender,
      // <input type="date"> needs YYYY-MM-DD, not a full ISO timestamp.
      dateOfBirth: member.dateOfBirth.slice(0, 10),
      cityId: member.cityId ?? '',
      contactMethod: member.contactMethod,
      marketingOptIn: member.marketingOptIn,
      emailBounced: member.emailBounced,
      emailHeldBack: member.emailHeldBack,
      emailVerified: member.emailVerified,
      mobileVerified: member.mobileVerified,
    });
    setEditing(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/admin/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);
    // Surface the API's own message (e.g. "That email is already in use by
    // another member.") rather than a generic one.
    if (!res.ok) { setError(typeof data.error === 'string' ? data.error : 'Please check the details.'); return; }
    // Re-fetch rather than patching state locally — the detail view shows
    // derived data (age, city name) the PATCH response doesn't include.
    const refreshed = await fetch(`/api/admin/members/${id}`).then((r) => r.json());
    setMember(refreshed);
    setEditing(false);
    setSaved(true);
  }

  async function handleDelete() {
    setError(null);
    setDeleting(true);
    const res = await fetch(`/api/admin/members/${id}`, { method: 'DELETE' });
    const data = await res.json();
    setDeleting(false);
    if (!res.ok) {
      setError(typeof data.error === 'string' ? data.error : 'Could not delete this member.');
      setConfirmingDelete(false);
      return;
    }
    router.push(backHref);
    router.refresh();
  }

  if (!member) return <Loader label="Loading member…" />;

  const age = calculateAge(new Date(member.dateOfBirth));

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink href={backHref}>Back to members</BackLink>
      <h1 className="mb-1 text-2xl font-extrabold text-ink">{member.name}</h1>
      <p className="mb-6 text-sm text-ink/60">
        {[member.email, member.mobile || 'No mobile', member.city?.name ?? 'No city', `${age} years old`].join(' · ')}
        {!member.agreedTerms && <span className="ml-2 font-bold text-coral">(T&Cs not yet accepted)</span>}
      </p>

      {saved && !editing && <p className="mb-4 text-sm font-bold text-green-dark">Member details updated.</p>}

      {/* Everything about how we reach them and where their account stands (Gil, Q15). */}
      {!editing && (
        <Card className="mb-6">
          <h2 className="mb-2 font-extrabold text-ink">Account and contact</h2>
          <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
            <InfoRow label="Contact method" value={CONTACT_LABELS[member.contactMethod] ?? member.contactMethod} />
            <InfoRow label="Special offers" value={member.marketingOptIn ? 'Yes, opted in' : 'No'} />
            {/* A bounced address only drops out of blasts: account, booking and results emails still go (memberFilter.ts). */}
            <InfoRow
              label="Email"
              value={member.emailBounced ? 'Bounced: left out of email blasts' : 'Working'}
              note={member.emailBounced ? `Booking and results emails still go to it.${member.bounceReason ? ` The mail service said: “${member.bounceReason}”` : ''}` : undefined}
              warn={member.emailBounced}
            />
            {(member.emailCheck || member.emailHeldBack) && (
              <InfoRow
                label="Email check"
                value={member.emailHeldBack ? 'Couldn’t confirm it: held back from email blasts' : (member.emailCheck ?? '')}
                note={member.emailHeldBack ? `Booking and results emails still go to it.${member.emailCheck ? ` The check said: “${member.emailCheck}”` : ''}` : undefined}
                warn={member.emailHeldBack}
              />
            )}
            <InfoRow label="Email confirmed" value={member.emailVerified ? 'Yes' : 'No'} warn={!member.emailVerified} />
            <InfoRow label="Mobile confirmed" value={member.mobileVerified ? 'Yes' : 'No'} warn={!member.mobileVerified} />
            <InfoRow label="Terms & Conditions" value={member.agreedTerms ? `Accepted${member.agreedTermsAt ? ` on ${new Date(member.agreedTermsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}` : 'Not yet accepted'} warn={!member.agreedTerms} />
            <InfoRow label="Password" value={member.awaitingPasswordSetup ? 'Not set yet (added by a friend)' : member.passwordSetByAdmin ? 'The one FastMatch set (they’ll be asked to keep or change it)' : 'Their own'} />
            {member.isAdmin && <InfoRow label="Admin access" value="Yes" />}
            {/* Sydney time. "Profile updated" is only their own changes, not Gil's edits. */}
            <InfoRow label="Last login" value={activityTime(member.lastLoginAt, EVENT_TIME_ZONE)} />
            <InfoRow label="Profile updated" value={activityTime(member.profileUpdatedAt, EVENT_TIME_ZONE)} note={member.profileUpdatedAt ? 'When they last changed their own details.' : undefined} />
          </dl>
        </Card>
      )}
      {error && !editing && !confirmingDelete && <p className="mb-4 text-sm font-medium text-coral">{error}</p>}

      {editing && (
        <Card className="mb-6">
          <h2 className="mb-3 font-extrabold text-ink">Edit member</h2>
          <form onSubmit={handleSave}>
            <Field label="Full name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Email"><Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            {/* Required, unless the member has none yet (imported from the old site). */}
            <Field label="Mobile"><Input required={!!member.mobile} title={AU_MOBILE_MESSAGE} value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Gender">
                <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="MALE">Male</option><option value="FEMALE">Female</option>
                </Select>
              </Field>
              <Field label="Date of birth">
                <Input type="date" required max={latestAdultDateOfBirth()} value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
              </Field>
            </div>
            <Field label="City">
              <Select value={form.cityId} onChange={(e) => setForm({ ...form, cityId: e.target.value })}>
                {!form.cityId && <option value="">No city</option>}
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Preferred contact method">
              <Select value={form.contactMethod} onChange={(e) => setForm({ ...form, contactMethod: e.target.value })}>
                {Object.entries(CONTACT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </Field>
            <Tick label="Receive special offers" hint="Blasts go only to members who opted in." checked={form.marketingOptIn} onChange={(v) => setForm({ ...form, marketingOptIn: v })} />
            <Tick label="Email bounced" hint="Leaves this address out of email blasts. Untick once it's been fixed to include it again. Booking and results emails go to it either way." checked={form.emailBounced} onChange={(v) => setForm({ ...form, emailBounced: v })} />
            <Tick label="Held back after the email check" hint="The email check couldn't confirm this address, so it's left out of email blasts. Untick it if you know the address works." checked={form.emailHeldBack} onChange={(v) => setForm({ ...form, emailHeldBack: v })} />
            <Tick label="Email confirmed" checked={form.emailVerified} onChange={(v) => setForm({ ...form, emailVerified: v })} />
            <Tick label="Mobile confirmed" hint="Both must be confirmed to book online." checked={form.mobileVerified} onChange={(v) => setForm({ ...form, mobileVerified: v })} />
            {error && <p className="mb-4 text-sm font-medium text-coral">{error}</p>}
            <div className="flex gap-2">
              <Button type="submit" disabled={saving} loading={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
              <Button type="button" variant="ghost" onClick={() => { setEditing(false); setError(null); }}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="mb-6">
        {/* Every booking is listed; "attended" counts only paid ones at events that have happened. */}
        <h2 className="font-extrabold text-ink">Bookings ({member.bookings.length})</h2>
        <p className="mb-3 text-sm text-ink/60">
          Events attended: <b className="text-ink">{member.bookings.filter((b) => attendedBooking(b)).length}</b>{' '}
          <span className="text-ink/40">(paid, at events that have happened)</span>
        </p>
        {member.bookings.length === 0 && <p className="text-sm text-ink/40">No bookings yet.</p>}
        <div className="space-y-2">
          {member.bookings.map((b) => (
            <div key={b.id} className="flex items-center justify-between rounded-lg bg-cream/40 p-3">
              <div>
                <div className="text-sm font-bold text-ink">{b.event.name}</div>
                <div className="text-xs text-ink/50">
                  {venueLine(b.event.venue)} · {new Date(b.event.startsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: timeZoneForCity(b.event.city?.name) })} · Badge #{b.badge}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <Badge tone={b.status === 'CONFIRMED' ? 'green' : 'muted'}>{bookingStatusLabel(b.status, formatPrice(b.paidAmount))}</Badge>
                {b.checkedIn && <Badge tone="plum">Checked in</Badge>}
                {/* The card payment in Stripe (a friend's is the member's who brought them). */}
                {hasStripePayment(b) && (
                  <a href={`/api/admin/bookings/${b.id}/stripe?open=1`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-plum hover:underline">
                    View in Stripe
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mb-6">
        {/* Logged in, on the event's own page; times on Sydney's clock. */}
        <h2 className="font-extrabold text-ink">Events viewed ({member._count.eventViews})</h2>
        <p className="mb-3 text-sm text-ink/60">Event pages they opened while logged in, latest first.</p>
        {member.eventViews.length === 0 && <p className="text-sm text-ink/40">None yet.</p>}
        <div className="space-y-2">
          {member.eventViews.map((v) => (
            <div key={v.eventId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-cream/40 p-3">
              <div>
                <a href={`/admin/events/${v.event.id}`} className="text-sm font-bold text-ink hover:text-plum hover:underline">{v.event.name}</a>
                <div className="text-xs text-ink/50">
                  {venueLine(v.event.venue)} · {new Date(v.event.startsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: timeZoneForCity(v.event.city?.name) })}
                </div>
              </div>
              <div className="text-right text-xs text-ink/60">
                <div><b className="text-ink">{v.viewCount === 1 ? 'Viewed once' : `Viewed ${v.viewCount} times`}</b></div>
                <div>Last {activityTime(v.lastViewedAt, EVENT_TIME_ZONE)}{v.viewCount > 1 && <> · first {activityTime(v.firstViewedAt, EVENT_TIME_ZONE)}</>}</div>
              </div>
            </div>
          ))}
        </div>
        {member._count.eventViews > member.eventViews.length && (
          <p className="mt-2 text-xs text-ink/50">And {member._count.eventViews - member.eventViews.length} more, viewed earlier.</p>
        )}
      </Card>

      <Card className="mb-6">
        <h2 className="font-extrabold text-ink">Blast clicks ({member._count.blastClicks})</h2>
        <p className="mb-3 text-sm text-ink/60">Links they clicked in our blast emails, latest first.</p>
        {member.blastClicks.length === 0 && <p className="text-sm text-ink/40">None yet.</p>}
        <div className="space-y-2">
          {member.blastClicks.map((c) => (
            <div key={c.linkId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-cream/40 p-3">
              <div>
                <a href={`/admin/blasts/${c.blast.id}?tab=clicks`} className="text-sm font-bold text-ink hover:text-plum hover:underline">{c.blast.title}</a>
                <div className="text-xs text-ink/50">{c.link}</div>
              </div>
              <div className="text-right text-xs text-ink/60">
                <div><b className="text-ink">{c.clickCount === 1 ? 'Clicked once' : `Clicked ${c.clickCount} times`}</b></div>
                <div>Last {activityTime(c.lastClickedAt, EVENT_TIME_ZONE)}{c.clickCount > 1 && <> · first {activityTime(c.firstClickedAt, EVENT_TIME_ZONE)}</>}</div>
              </div>
            </div>
          ))}
        </div>
        {member._count.blastClicks > member.blastClicks.length && (
          <p className="mt-2 text-xs text-ink/50">And {member._count.blastClicks - member.blastClicks.length} more, clicked earlier.</p>
        )}
      </Card>

      <Card className="mb-6">
        <h2 className="mb-3 font-extrabold text-ink">Matches ({member.matches.length})</h2>
        {member.matches.length === 0 && <p className="text-sm text-ink/40">No matches yet.</p>}
        <div className="flex flex-wrap gap-2">
          {member.matches.map((m) => (
            <Badge key={m.id} tone={m.result === 'DATE' ? 'green' : 'plum'}>{m.result === 'DATE' ? 'Date match' : 'Friend match'}</Badge>
          ))}
        </div>
      </Card>

      {confirmingDelete && (
        <Card className="mb-6">
          <h2 className="mb-2 font-extrabold text-coral">Delete {member.name}?</h2>
          <p className="mb-3 text-sm text-ink/70">
            This permanently removes the member and cannot be undone.
            {member.bookings.length + member.matches.length > 0 ? (
              <>
                {' '}It will also delete{' '}
                <strong>
                  {member.bookings.length} booking{member.bookings.length === 1 ? '' : 's'} and{' '}
                  {member.matches.length} match{member.matches.length === 1 ? '' : 'es'}
                </strong>
                , along with any ratings they gave or received. Past bookings feed the revenue
                reports, so those totals will change.
              </>
            ) : (
              ' They have no bookings or matches, so nothing else is affected.'
            )}
          </p>
          {error && <p className="mb-3 text-sm font-medium text-coral">{error}</p>}
          <div className="flex gap-2">
            <Button variant="danger" disabled={deleting} loading={deleting} onClick={handleDelete}>
              {deleting ? 'Deleting…' : 'Yes, delete permanently'}
            </Button>
            <Button variant="ghost" onClick={() => { setConfirmingDelete(false); setError(null); }}>Cancel</Button>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => router.push(backHref)}>Back to Members</Button>
        {!editing && <Button onClick={startEditing}>Edit member</Button>}
        {!confirmingDelete && <Button variant="danger" onClick={() => { setConfirmingDelete(true); setError(null); }}>Delete member</Button>}
      </div>
    </div>
  );
}

const CONTACT_LABELS: Record<string, string> = {
  EMAIL_AND_SMS: 'Email and SMS',
  EMAIL: 'Email',
  SMS: 'SMS',
  DO_NOT_CONTACT: 'Do not contact',
};

function InfoRow({ label, value, note, warn = false }: { label: string; value: string; note?: string; warn?: boolean }) {
  return (
    <>
      <dt className="text-ink/50">{label}</dt>
      <dd className={`min-w-0 break-words ${warn ? 'font-bold text-coral' : 'font-bold text-ink'}`}>
        {value}
        {note && <span className="mt-0.5 block text-xs font-normal text-ink/50">{note}</span>}
      </dd>
    </>
  );
}

function Tick({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="mb-3 flex items-start gap-2 text-sm font-semibold text-ink">
      <input type="checkbox" className="mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <span className="block text-xs font-normal text-ink/50">{hint}</span>}
      </span>
    </label>
  );
}
