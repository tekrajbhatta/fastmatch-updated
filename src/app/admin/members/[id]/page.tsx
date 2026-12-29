'use client';

import { useState, useEffect, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { Card, Badge, Button, Field, Input, Select, Loader, BackLink, Tick, TitleRow, FORM_PANEL, ROW, ROWS, ROW_NAME } from '@/components/ui';
import Gone from '@/components/admin/Gone';
import Modal, { ModalActions } from '@/components/Modal';
import { ButtonLink, linkClass } from '@/components/site/button';
import { FormError, FormSuccess } from '@/components/site/form';
import { NETWORK_ERROR } from '@/lib/networkError';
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
  const [member, setMember] = useState<MemberDetail | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [gone, setGone] = useState<{ why: 'missing' | 'unreachable'; text?: string } | null>(null);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', mobile: '', gender: 'MALE', dateOfBirth: '', cityId: '',
    contactMethod: 'EMAIL_AND_SMS', marketingOptIn: false, emailBounced: false, emailHeldBack: false, emailVerified: false, mobileVerified: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Two-step delete: the first click only opens the question, which
  // spells out exactly what will be destroyed. A single misclick on a row
  // that has paid bookings behind it should never be enough.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // "Back to members" (and after a delete): the list as it was left, same
  // page, filter and sort (src/lib/membersListReturn.ts).
  const [backHref, setBackHref] = useState(MEMBERS_LIST);
  useEffect(() => { setBackHref(backToMembersList(savedMembersList())); }, []);

  useEffect(() => {
    fetch(`/api/admin/members/${id}`).then(async (r) => {
      if (r.status === 404) {
        // A franchisee's login isn't a member: the site says where it is.
        const said = (await r.json().catch(() => ({}))).error;
        setGone({ why: 'missing', text: typeof said === 'string' && said !== 'Not found' ? said : undefined });
        return;
      }
      if (!r.ok) throw new Error(`${r.status}`);
      setMember(await r.json());
    }).catch(() => setGone({ why: 'unreachable' }));
    fetch('/api/cities').then((r) => r.json()).then((c) => setCities(Array.isArray(c) ? c : [])).catch(() => {});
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
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res) { setSaving(false); setError(NETWORK_ERROR); return; }
    // Surface the API's own message (e.g. "That email is already in use by
    // another member.") rather than a generic one.
    if (!res.ok) { setSaving(false); setError(typeof data.error === 'string' ? data.error : 'Please check the details.'); return; }
    // Re-fetch rather than patching state locally — the detail view shows
    // derived data (age, city name) the PATCH response doesn't include. It's
    // saved even if that fails: then what the answer does say, and the city.
    const refreshed = await fetch(`/api/admin/members/${id}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    setMember((m) => refreshed ?? (m && { ...m, ...data, city: cities.find((c) => c.id === data.cityId) ?? null }));
    setSaving(false);
    setEditing(false);
    setSaved(true);
  }

  async function handleDelete() {
    setError(null);
    setDeleting(true);
    const res = await fetch(`/api/admin/members/${id}`, { method: 'DELETE' }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res?.ok) {
      setDeleting(false);
      setError(!res ? NETWORK_ERROR : typeof data.error === 'string' ? data.error : 'Could not delete this member.');
      return;
    }
    // Loaded afresh: router.push left about 1 in 24 here, on the page of
    // someone who's gone (a fault of React 19.2, as on the event cards).
    window.location.assign(backHref);
  }

  if (!member) return gone ? <Gone what="member" why={gone.why} text={gone.text} /> : <Loader label="Loading member…" />;

  const age = calculateAge(new Date(member.dateOfBirth));
  const attended = member.bookings.filter((b) => attendedBooking(b)).length;
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const day = (at: string, city?: string) => new Date(at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: timeZoneForCity(city) });

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={backHref} className="!-mb-2.5">Back to members</BackLink>
      <TitleRow
        title={member.name}
        help={(
          <span className="[overflow-wrap:anywhere]">
            {[member.email, member.mobile || 'No mobile', member.city?.name ?? 'No city', `${age} years old`].join(' · ')}
            {!member.agreedTerms && <strong className="font-bold text-amber"> (T&amp;Cs not yet accepted)</strong>}
          </span>
        )}
      >
        {!editing && <Button type="button" variant="ghost" onClick={startEditing}><Icon name="edit" size={19} className="max-sm:hidden" />Edit member</Button>}
        <Button type="button" variant="danger" onClick={() => { setConfirmingDelete(true); setError(null); }}>Delete member</Button>
      </TitleRow>

      {saved && !editing && <FormSuccess>Member details updated.</FormSuccess>}

      {editing && (
        <form onSubmit={handleSave} aria-labelledby="edit-title" className={FORM_PANEL}>
          <h2 id="edit-title" className="mb-4 text-step text-ink">Edit member</h2>
          <div className="grid grid-cols-1 gap-x-11 lg:grid-cols-2">
            <div className="min-w-0">
              <Field label="Full name"><Input required value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
              <Field label="Email"><Input type="email" required value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
              <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                {/* Required, unless the member has none yet (imported from the old site). */}
                <Field label="Mobile"><Input required={!!member.mobile} title={AU_MOBILE_MESSAGE} value={form.mobile} onChange={(e) => set({ mobile: e.target.value })} /></Field>
                <Field label="City">
                  <Select value={form.cityId} onChange={(e) => set({ cityId: e.target.value })}>
                    {!form.cityId && <option value="">No city</option>}
                    {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </Field>
                <Field label="Gender">
                  <Select value={form.gender} onChange={(e) => set({ gender: e.target.value })}>
                    <option value="MALE">Male</option><option value="FEMALE">Female</option>
                  </Select>
                </Field>
                <Field label="Date of birth">
                  <Input type="date" required max={latestAdultDateOfBirth()} value={form.dateOfBirth} onChange={(e) => set({ dateOfBirth: e.target.value })} />
                </Field>
              </div>
              <Field label="Preferred contact method">
                <Select value={form.contactMethod} onChange={(e) => set({ contactMethod: e.target.value })}>
                  {Object.entries(CONTACT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
              </Field>
            </div>
            <div className="mb-5 flex min-w-0 flex-col gap-3">
              <Tick label="Receive special offers" hint="Blasts go only to members who opted in." checked={form.marketingOptIn} onChange={(e) => set({ marketingOptIn: e.target.checked })} />
              <Tick label="Email bounced" hint="Leaves this address out of email blasts. Untick once it's been fixed to include it again. Booking and results emails go to it either way." checked={form.emailBounced} onChange={(e) => set({ emailBounced: e.target.checked })} />
              <Tick label="Held back after the email check" hint="The email check couldn't confirm this address, so it's left out of email blasts. Untick it if you know the address works." checked={form.emailHeldBack} onChange={(e) => set({ emailHeldBack: e.target.checked })} />
              <Tick label="Email confirmed" checked={form.emailVerified} onChange={(e) => set({ emailVerified: e.target.checked })} />
              <Tick label="Mobile confirmed" hint="Both must be confirmed to book online." checked={form.mobileVerified} onChange={(e) => set({ mobileVerified: e.target.checked })} />
            </div>
          </div>
          {error && !confirmingDelete && <FormError className="mb-5">{error}</FormError>}
          <div className="flex flex-wrap gap-2.5 border-t border-line pt-5 max-sm:[&>*]:flex-1">
            <Button type="submit" disabled={saving} loading={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
            <Button type="button" variant="ghost" onClick={() => { setEditing(false); setError(null); }}>Cancel</Button>
          </div>
        </form>
      )}

      <div className={`grid grid-cols-1 items-start gap-6 ${editing ? '' : 'lg:grid-cols-[1fr_1.42fr]'}`}>
        {/* Everything about how we reach them and where their account stands (Gil, Q15). */}
        {!editing && (
          <Card className="min-w-0">
            <h2 className="mb-1 text-h2-admin text-ink">Account and contact</h2>
            <dl className="divide-y divide-line">
              <InfoRow label="Contact method" value={CONTACT_LABELS[member.contactMethod] ?? member.contactMethod} />
              <InfoRow label="Special offers" value={member.marketingOptIn ? 'Yes, opted in' : 'No'} />
              {/* A bounced address only drops out of blasts: account, booking and results emails still go (memberFilter.ts). */}
              <InfoRow
                label="Email"
                value={member.emailBounced ? 'Bounced: left out of email blasts' : 'Working'}
                note={member.emailBounced ? `Booking and results emails still go to it.${member.bounceReason ? ` The mail service said: “${member.bounceReason}”` : ''}` : undefined}
                tone={member.emailBounced ? 'bad' : undefined}
              />
              {(member.emailCheck || member.emailHeldBack) && (
                <InfoRow
                  label="Email check"
                  value={member.emailHeldBack ? 'Couldn’t confirm it: held back from email blasts' : (member.emailCheck ?? '')}
                  note={member.emailHeldBack ? `Booking and results emails still go to it.${member.emailCheck ? ` The check said: “${member.emailCheck}”` : ''}` : undefined}
                  tone={member.emailHeldBack ? 'warn' : undefined}
                />
              )}
              <InfoRow label="Email confirmed" value={member.emailVerified ? 'Yes' : 'No'} tone={member.emailVerified ? undefined : 'warn'} />
              <InfoRow label="Mobile confirmed" value={member.mobileVerified ? 'Yes' : 'No'} tone={member.mobileVerified ? undefined : 'warn'} />
              <InfoRow label="Terms & Conditions" value={member.agreedTerms ? `Accepted${member.agreedTermsAt ? ` on ${new Date(member.agreedTermsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}` : 'Not yet accepted'} tone={member.agreedTerms ? undefined : 'warn'} />
              <InfoRow label="Password" value={member.awaitingPasswordSetup ? 'Not set yet (added by a friend)' : member.passwordSetByAdmin ? 'The one FastMatch set (they’ll be asked to keep or change it)' : 'Their own'} />
              {member.isAdmin && <InfoRow label="Admin access" value="Yes" />}
              {/* Sydney time. "Profile updated" is only their own changes, not Gil's edits. */}
              <InfoRow label="Last login" value={activityTime(member.lastLoginAt, EVENT_TIME_ZONE)} />
              <InfoRow label="Profile updated" value={activityTime(member.profileUpdatedAt, EVENT_TIME_ZONE)} note={member.profileUpdatedAt ? 'When they last changed their own details.' : undefined} />
            </dl>
          </Card>
        )}

        <div className="flex min-w-0 flex-col gap-6">
          {/* Every booking is listed; "attended" counts only paid ones at events that have happened. */}
          <Section title={`Bookings (${member.bookings.length})`} help={<>Events attended: <strong className="text-ink">{attended}</strong> (paid, at events that have happened)</>}>
            {member.bookings.length === 0 && <li className={ROW}>No bookings yet.</li>}
            {member.bookings.map((b) => {
              const label = bookingStatusLabel(b.status, formatPrice(b.paidAmount));
              return (
                <li key={b.id} className={ROW}>
                  <div className="min-w-0 flex-[1_1_240px] break-words">
                    <p className="font-bold text-ink">{b.event.name}</p>
                    <p>{venueLine(b.event.venue)} · <span className="whitespace-nowrap">{day(b.event.startsAt, b.event.city?.name)}</span> · <span className="whitespace-nowrap">Badge #{b.badge}</span></p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 sm:justify-end">
                    <Badge tone={b.status === 'CONFIRMED' ? 'green' : b.status === 'PENDING' ? 'amber' : b.status === 'CANCELLED' ? 'red' : 'muted'}>{label}</Badge>
                    {b.checkedIn && <Badge tone="lime"><Icon name="check" size={16} strokeWidth={2.6} />Checked in</Badge>}
                    {/* The card payment in Stripe (a friend's is the member's who brought them). */}
                    {hasStripePayment(b) && <a href={`/api/admin/bookings/${b.id}/stripe?open=1`} target="_blank" rel="noopener noreferrer" className={linkClass}>View in Stripe</a>}
                  </div>
                </li>
              );
            })}
          </Section>

          {/* Logged in, on the event's own page; times on Sydney's clock. */}
          <Section title={`Events viewed (${member._count.eventViews})`} help="Event pages they opened while logged in, latest first.">
            {member.eventViews.length === 0 && <li className={ROW}>None yet.</li>}
            {member.eventViews.map((v) => (
              <li key={v.eventId} className={ROW}>
                <div className="min-w-0 flex-[1_1_240px] break-words">
                  <a href={`/admin/events/${v.event.id}`} className={ROW_NAME}>{v.event.name}</a>
                  <p>{venueLine(v.event.venue)} · <span className="whitespace-nowrap">{day(v.event.startsAt, v.event.city?.name)}</span></p>
                </div>
                <Times what="Viewed" count={v.viewCount} last={v.lastViewedAt} first={v.firstViewedAt} />
              </li>
            ))}
            {member._count.eventViews > member.eventViews.length && <li className={ROW}>And {member._count.eventViews - member.eventViews.length} more, viewed earlier.</li>}
          </Section>

          <Section title={`Blast clicks (${member._count.blastClicks})`} help="Links they clicked in our blast emails, latest first.">
            {member.blastClicks.length === 0 && <li className={ROW}>None yet.</li>}
            {member.blastClicks.map((c) => (
              <li key={c.linkId} className={ROW}>
                <div className="min-w-0 flex-[1_1_240px] break-words">
                  <a href={`/admin/blasts/${c.blast.id}?tab=clicks`} className={ROW_NAME}>{c.blast.title}</a>
                  <p className="[overflow-wrap:anywhere]">{c.link}</p>
                </div>
                <Times what="Clicked" count={c.clickCount} last={c.lastClickedAt} first={c.firstClickedAt} />
              </li>
            ))}
            {member._count.blastClicks > member.blastClicks.length && <li className={ROW}>And {member._count.blastClicks - member.blastClicks.length} more, clicked earlier.</li>}
          </Section>

          <Section title={`Matches (${member.matches.length})`}>
            {member.matches.length === 0 ? <li className={ROW}>No matches yet.</li> : (
              <li className="flex flex-wrap gap-2 px-5 py-4 sm:px-6">
                {member.matches.map((m) => (m.result === 'DATE'
                  ? <Badge key={m.id} tone="plum"><Icon name="heart" size={16} strokeWidth={2.4} />Date match</Badge>
                  : <Badge key={m.id} tone="lime"><Icon name="smile" size={16} strokeWidth={2.4} />Friend match</Badge>))}
              </li>
            )}
          </Section>
        </div>
      </div>

      {/* The page is long: back from its end too, on a phone. */}
      <ButtonLink href={backHref} variant="secondary" size="card" className="sm:hidden">Back to members</ButtonLink>

      {confirmingDelete && (
        <Modal title={`Delete ${member.name}?`} onClose={() => { setConfirmingDelete(false); setError(null); }} busy={deleting}>
          <p className="leading-[1.55] text-ink-soft">
            This permanently removes the member and cannot be undone.
            {member.bookings.length + member.matches.length > 0 ? (
              <>
                {' '}It will also delete{' '}
                <strong className="text-ink">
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
          {error && <FormError className="mt-4">{error}</FormError>}
          <ModalActions>
            <Button type="button" variant="ghost" disabled={deleting} onClick={() => { setConfirmingDelete(false); setError(null); }}>Cancel</Button>
            <Button type="button" variant="danger" disabled={deleting} loading={deleting} onClick={handleDelete}>{deleting ? 'Deleting…' : 'Yes, delete permanently'}</Button>
          </ModalActions>
        </Modal>
      )}
    </div>
  );
}

const CONTACT_LABELS: Record<string, string> = {
  EMAIL_AND_SMS: 'Email and SMS',
  EMAIL: 'Email',
  SMS: 'SMS',
  DO_NOT_CONTACT: 'Do not contact',
};

/** One line of "Account and contact". `tone`: something to put right (red: it doesn't work). */
function InfoRow({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: 'warn' | 'bad' }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-5 gap-y-0.5 py-2.5 leading-[1.45]">
      <dt className="flex-none text-ink-soft">{label}</dt>
      <dd className={`min-w-0 flex-[1_1_0%] break-words text-right font-bold ${tone === 'bad' ? 'text-error' : tone === 'warn' ? 'text-amber' : 'text-ink'}`}>{value}</dd>
      {note && <dd className="w-full text-ink-soft [overflow-wrap:anywhere]">{note}</dd>}
    </div>
  );
}

/** A heading, a line of help, and rows in a white card. */
function Section({ title, help, children }: { title: string; help?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-h2-admin text-ink">{title}</h2>
      {help && <p className="mt-1 leading-[1.45] text-ink-soft">{help}</p>}
      <ul className={`mt-3 ${ROWS}`}>{children}</ul>
    </section>
  );
}

/** "Viewed 3 times", and when: last, and first if there was more than one. On Sydney's clock. */
function Times({ what, count, last, first }: { what: string; count: number; last: string; first: string }) {
  return (
    <div className="sm:text-right">
      <p className="font-bold text-ink">{count === 1 ? `${what} once` : `${what} ${count} times`}</p>
      <p className="whitespace-nowrap">Last {activityTime(last, EVENT_TIME_ZONE)}</p>
      {count > 1 && <p className="whitespace-nowrap">First {activityTime(first, EVENT_TIME_ZONE)}</p>}
    </div>
  );
}
