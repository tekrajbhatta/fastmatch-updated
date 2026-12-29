'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { FormCard, FormTitle, SentCard, SplitLayout } from '@/components/site/layout';
import { Button, ButtonLink } from '@/components/site/button';
import EmailText from '@/components/site/EmailText';
import { Field, FormError, RadioCards, TextInput } from '@/components/site/form';
import { FRIENDS_PHOTO } from '@/components/site/photos';
import SessionExpired from '@/components/site/SessionExpired';
import { verifyMobileHref } from '@/lib/accountSetup';

const EMPTY = { email: '', name: '', mobile: '', gender: '', age: '' };

const GENDERS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
];

const STEPS = ["Fill out your friend's details", 'We email them an invitation', 'They sign up for free'];

/** The old site's Tell A Friend page: register a friend, who's emailed an invitation. */
export default function TellAFriendPage() {
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ name: string; email: string } | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  // Invitations need a confirmed mobile (the API says why). Known from the
  // member's details as the page opens, so they aren't asked to fill in the
  // form first; and from the API's answer, if that changed since.
  const [needsMobile, setNeedsMobile] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (!d.member) setNeedsLogin(true);
        else if (!d.member.mobileVerified) setNeedsMobile(true);
      })
      // Couldn't tell: the form stays, and the API still checks.
      .catch(() => {});
  }, []);

  // Once sent, the page is shorter: on a phone the thanks would be left above the screen.
  useEffect(() => {
    if (sent) document.getElementById('sent')?.scrollIntoView({ block: 'nearest' });
  }, [sent]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSending(true);
    const res = await fetch('/api/tell-a-friend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setSending(false);
    // Logged out since the page opened: say so, rather than "Not authenticated".
    if (res?.status === 401) { setNeedsLogin(true); return; }
    if (res?.status === 403 && Array.isArray(data.unfinished) && data.unfinished.includes('mobile')) { setNeedsMobile(true); return; }
    if (!res?.ok) { setError(typeof data.error === 'string' ? data.error : 'Sorry, something went wrong. Please try again.'); return; }
    setSent({ name: data.name, email: data.email });
    setForm(EMPTY);
  }

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <SplitLayout
      eyebrow="Share FastMatch"
      title="Tell A Friend"
      lead={
        <>
          If you&apos;d like some of your friends to know about FastMatch, then simply fill out their details and
          we&apos;ll email them an invitation to join our site.
        </>
      }
      intro={(
        <ol className="mt-1 flex flex-col gap-3">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-3.5 text-[17px] font-semibold leading-[1.4] text-ink">
              <span aria-hidden="true" className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-lime font-extrabold leading-none text-plum">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      )}
      photo={FRIENDS_PHOTO}
    >
      {needsLogin ? (
        <FormCard><SessionExpired next="/tell-a-friend" /></FormCard>
      ) : needsMobile ? (
        // In place of the form, like SessionExpired: back here once it's confirmed.
        <FormCard>
          <p className="text-[17px] leading-[1.55] text-ink-soft">Please confirm your mobile number before inviting friends.</p>
          <ButtonLink href={verifyMobileHref('/tell-a-friend')} block>Confirm your mobile</ButtonLink>
        </FormCard>
      ) : sent ? (
        // Never "Invitation sent": someone who's a member already gets none, and that's not ours to tell.
        <SentCard id="sent" title="Thanks!">
          <p>
            If {sent.name} (<EmailText>{sent.email}</EmailText>) isn&apos;t with FastMatch yet, we&apos;ve emailed them an invitation to join.
          </p>
          <Button type="button" variant="secondary" size="section" onClick={() => setSent(null)}>Tell another friend</Button>
        </SentCard>
      ) : (
        <FormCard className="flex-1">
          <FormTitle>Friend&apos;s information</FormTitle>
          {/* autoComplete off: otherwise the browser offers the MEMBER's own details. */}
          <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-[22px]">
            <Field label="Email"><TextInput type="email" required autoComplete="off" value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
            <Field label="First name"><TextInput required autoComplete="off" value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label="Mobile"><TextInput type="tel" required autoComplete="off" placeholder="04XX XXX XXX" value={form.mobile} onChange={(e) => set({ mobile: e.target.value })} /></Field>
            {/* Gender and Age share a row when the two option tiles still fit
                their labels, and stack on a phone. */}
            <div className="flex flex-wrap gap-x-4 gap-y-[22px]">
              <div className="min-w-0 flex-[3_1_270px]">
                <RadioCards legend="Gender" name="gender" required value={form.gender} options={GENDERS} onChange={(gender) => set({ gender })} />
              </div>
              <Field label="Age" className="flex-[1_1_96px]">
                <TextInput type="number" required min={18} max={99} autoComplete="off" value={form.age} onChange={(e) => set({ age: e.target.value })} />
              </Field>
            </div>
            {error && <FormError>{error}</FormError>}
            <Button type="submit" disabled={sending} loading={sending} block className="mt-auto">
              {sending ? 'Sending…' : <>Send invitation<Icon name="arrow-right" size={20} strokeWidth={2.2} /></>}
            </Button>
          </form>
        </FormCard>
      )}
    </SplitLayout>
  );
}
