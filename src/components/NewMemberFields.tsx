'use client';

import { Field, Input, Select, Tick } from '@/components/ui';
import { PasswordInput } from '@/components/site/form';
import { AU_MOBILE_MESSAGE } from '@/lib/mobile';

/** A new member's details, as both of the admin's "Add member" forms collect them. */
export interface NewMemberForm {
  name: string; email: string; password: string; gender: string; dateOfBirth: string; mobile: string; cityId: string;
  confirmation: string; contactMethod: string; marketingOptIn: boolean;
}

export const BLANK_NEW_MEMBER: NewMemberForm = {
  name: '', email: '', password: '', gender: 'MALE', dateOfBirth: '', mobile: '', cityId: '',
  confirmation: 'CONFIRMED', contactMethod: 'EMAIL_AND_SMS', marketingOptIn: false,
};

// What each "Email/Phone confirmation" choice means for the person, shown
// under the select so the admin knows what will be sent.
const CONFIRMATION_HELP: Record<string, string> = {
  CONFIRMED: 'Nothing to confirm. They can book online straight away.',
  EMAIL: 'Email is confirmed. They’ll be texted a code to confirm their mobile.',
  PHONE: 'Mobile is confirmed. They’ll be emailed a link to confirm their email.',
  UNCONFIRMED: 'They’ll be emailed a link and texted a code, and must confirm both before booking online.',
};

/**
 * The member's boxes of an event's "Add a new member" and the Members page's
 * "Add member" — one set of them, so the two can't drift apart. Two to a line
 * where the form is wide enough.
 */
export default function NewMemberFields({ form, set, cities, confirmationNote }: {
  form: NewMemberForm;
  set: (patch: Partial<NewMemberForm>) => void;
  cities: { id: string; name: string }[];
  /** Added after the confirmation help ("Either way, they're booked into this event now."). */
  confirmationNote?: string;
}) {
  return (
    <>
      <div className="grid gap-x-4 [grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr))]">
        <Field label="Full name"><Input required value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        {/* autoComplete off / new-password: otherwise the browser offers the
            ADMIN's own saved login for these two fields. */}
        <Field label="Email"><Input type="email" required autoComplete="off" value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
      </div>
      <Field label="Password" boxId="new-member-password">
        <PasswordInput low id="new-member-password" required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => set({ password: e.target.value })} />
        <p className={HELP}>
          At least 8 characters. Give it to them yourself: it isn&apos;t emailed. They can log in with it, or choose their own (they&apos;re asked once, after logging in).
        </p>
      </Field>
      <div className="grid gap-x-4 [grid-template-columns:repeat(auto-fit,minmax(min(max(180px,40%),100%),1fr))]">
        <Field label="Gender">
          <Select value={form.gender} onChange={(e) => set({ gender: e.target.value })}>
            <option value="MALE">Male</option><option value="FEMALE">Female</option>
          </Select>
        </Field>
        <Field label="Date of birth">
          <Input type="date" required value={form.dateOfBirth} onChange={(e) => set({ dateOfBirth: e.target.value })} />
        </Field>
        <Field label="Mobile">
          <Input required autoComplete="off" inputMode="tel" placeholder="0412 345 678" title={AU_MOBILE_MESSAGE} value={form.mobile} onChange={(e) => set({ mobile: e.target.value })} />
        </Field>
        <Field label="Location">
          <Select required value={form.cityId} onChange={(e) => set({ cityId: e.target.value })}>
            <option value="" disabled>Select a location</option>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-x-4 [grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr))]">
        <Field label="Email/Phone confirmation">
          <Select value={form.confirmation} onChange={(e) => set({ confirmation: e.target.value })}>
            <option value="CONFIRMED">Confirmed</option>
            <option value="EMAIL">Confirmed Email</option>
            <option value="PHONE">Confirmed Phone</option>
            <option value="UNCONFIRMED">Unconfirmed</option>
          </Select>
          <p className={HELP}>
            {CONFIRMATION_HELP[form.confirmation]} The terms are accepted for them.{confirmationNote ? ` ${confirmationNote}` : ''}
          </p>
        </Field>
        <Field label="Preferred contact method">
          <Select value={form.contactMethod} onChange={(e) => set({ contactMethod: e.target.value })}>
            <option value="EMAIL_AND_SMS">Email and SMS</option>
            <option value="EMAIL">Email</option>
            <option value="SMS">SMS</option>
            <option value="DO_NOT_CONTACT">Do not contact</option>
          </Select>
        </Field>
      </div>
      <Tick checked={form.marketingOptIn} onChange={(e) => set({ marketingOptIn: e.target.checked })}
        label="Receive special offers" hint="Only tick if they've said yes. Blasts go only to members who opted in." />
    </>
  );
}

const HELP = 'mt-2 leading-[1.45] text-ink-soft';
