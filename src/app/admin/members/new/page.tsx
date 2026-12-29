'use client';

import { useEffect, useState } from 'react';
import { Button, BackLink, TitleRow, FORM_PANEL } from '@/components/ui';
import { ButtonLink } from '@/components/site/button';
import { FormError, Notice } from '@/components/site/form';
import { NETWORK_ERROR } from '@/lib/networkError';
import NewMemberFields, { BLANK_NEW_MEMBER, type NewMemberForm } from '@/components/NewMemberFields';
import { backToMembersList, savedMembersList, MEMBERS_LIST } from '@/lib/membersListReturn';
import { openAfresh } from '@/lib/openAfresh';

/**
 * The Members page's "Add member" (Gil, Q30: "you should be able to add
 * members even if they don't join an event"). Same details as an event's
 * "Add a new member", without the booking. They're emailed that they've been
 * registered, with a link to log in or choose their own password.
 */
export default function AddMemberPage() {
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState<NewMemberForm>(BLANK_NEW_MEMBER);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<{ id: string; name: string; missed: string[] } | null>(null);
  // "Back to members": the list as it was left (src/lib/membersListReturn.ts).
  const [backHref, setBackHref] = useState(MEMBERS_LIST);

  useEffect(() => {
    fetch('/api/cities').then((r) => r.json()).then((c) => setCities(Array.isArray(c) ? c : [])).catch(() => {});
    setBackHref(backToMembersList(savedMembersList()));
  }, []);

  const set = (patch: Partial<NewMemberForm>) => setForm((f) => ({ ...f, ...patch }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const res = await fetch('/api/admin/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res) { setSaving(false); setError(NETWORK_ERROR); return; }
    if (!res.ok) { setSaving(false); setError(typeof data.error === 'string' ? data.error : 'Please check the member details.'); return; }
    // The member IS saved; anything that couldn't be sent is for following up by hand.
    const n = data.notified ?? {};
    const missed = [
      n.registeredEmail === false && 'the "You’ve been registered" email',
      n.verificationEmail === false && 'the email confirmation link',
      n.verificationSms === false && 'the mobile confirmation code',
    ].filter(Boolean) as string[];
    if (missed.length === 0) { openAfresh(`/admin/members/${data.member.id}`); return; }
    setSaving(false);
    setAdded({ id: data.member.id, name: data.member.name, missed });
  }

  if (added) {
    return (
      <div role="status" className="flex flex-col items-start gap-6">
        <TitleRow title="Member added" />
        <Notice tone="warn" className="flex flex-col gap-2">
          {added.missed.map((m) => <p key={m}>{added.name} was added, but {m} couldn&apos;t be sent.</p>)}
          <p className="font-bold">Please contact them directly.</p>
        </Notice>
        <ButtonLink href={`/admin/members/${added.id}`} size="card" wrap>View {added.name}</ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={backHref} className="!-mb-2.5">Back to members</BackLink>
      <TitleRow
        title="Add member"
        help={(
          <>
            Registers someone without booking them into an event (to add them to an event, use its &ldquo;Add a new member&rdquo;).
            They&apos;re emailed that they&apos;ve been registered, with a link to log in or choose their own password.
          </>
        )}
      />
      <form onSubmit={handleSubmit} aria-labelledby="member-title" className={`w-full max-w-[880px] ${FORM_PANEL}`}>
        <h2 id="member-title" className="mb-4 text-step text-ink">Member details</h2>
        <NewMemberFields form={form} set={set} cities={cities} />
        {error && <FormError className="mt-5">{error}</FormError>}
        <div className="mt-5 border-t border-line pt-5">
          <Button type="submit" disabled={saving} loading={saving} className="max-sm:w-full">{saving ? 'Saving…' : 'Create member'}</Button>
        </div>
      </form>
    </div>
  );
}
