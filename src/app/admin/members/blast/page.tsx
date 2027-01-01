'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Button, Card, Field, Input, Select, Loader, BackLink, TitleRow, FORM_PANEL } from '@/components/ui';
import { SmsCredits, TextMessage } from '@/components/admin/blastLook';
import { linkClass } from '@/components/site/button';
import { FormError, FormSuccess } from '@/components/site/form';
import { LoadingNote } from '@/components/site/layout';
import BlastFields, { blastContentFrom, type BlastContent } from '@/components/BlastFields';
import BlastTestSend from '@/components/BlastTestSend';
import { resolveCampaignEmailHtml } from '@/lib/emails/campaignEmail';
import { memberFilterFromParams, memberFilterToParams, describeMemberFilter } from '@/lib/memberFilterParams';
import BlastSendProgress, { MAY_BE_GOING } from '@/components/BlastSendProgress';
import EmailPreview from '@/components/EmailPreview';
import Modal, { ModalActions } from '@/components/Modal';
import { NETWORK_ERROR } from '@/lib/networkError';
import { countOf } from '@/lib/plural';
import { leftOutSentence, leftOutPart, type LeftOutGroup } from '@/lib/campaigns/leftOut';
import { backToMembersList, savedMembersList } from '@/lib/membersListReturn';

interface BlastOption { id: string; title: string; blastStatus: string; reusable: boolean; hasBeenSent: boolean }
interface City { id: string; name: string }
interface SendState { id?: string; status: string; sentCount: number; failedCount?: number; totalRecipients: number }
/** "See who": a reason, its first names, and how many more (src/lib/campaigns/leftOutQuery.ts). */
interface LeftOutList extends LeftOutGroup { members: { id: string; name: string; email: string; mobile: string }[]; more: number }

const NEW = '__new__';
const EMPTY: BlastContent = {
  sendEmail: true, sendSms: false, subject: '', heading: '', freeText: '', eventDetailsText: '',
  bookingLink: '', photoUrl: '', venueLogoUrl: '', smsBody: '', ignorePreference: false,
  excludeBooked: false, excludeBookedEventId: null,
};

/**
 * "Click here to blast these filtered members" — the old admin's Blast page.
 * Takes the Members screen's filter (in the URL), lets the admin pick one of
 * their blasts (which fills in its content, editable here), test it, and send
 * it to exactly those members.
 *
 * Edits are saved to that blast, since Gil re-uses and edits his blasts
 * rather than writing a new one each time. Sending saves first, stores this
 * filter as the blast's recipients, then starts the normal send — so it shows
 * in the blast's History like any other send.
 */
export default function BlastFilteredMembersPage() {
  const [query, setQuery] = useState<string | null>(null);
  // Where the Members list was left in this tab (src/lib/membersListReturn.ts).
  const [savedList, setSavedList] = useState<string | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [blasts, setBlasts] = useState<BlastOption[]>([]);
  const [smsCredits, setSmsCredits] = useState<number | null>(null);

  const [selected, setSelected] = useState('');
  // The chosen blast's content is on its way, or couldn't be had.
  const [choosing, setChoosing] = useState(false);
  const [chooseFailed, setChooseFailed] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState<BlastContent>(EMPTY);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [audience, setAudience] = useState<{ matching: number; recipients: number; leftOut: LeftOutGroup[] } | null>(null);
  const [audienceFailed, setAudienceFailed] = useState(false);
  // "Try again" under a count that couldn't be had: counts again.
  const [recount, setRecount] = useState(0);
  // "See who": the members left out, under each reason. Loaded when opened.
  const [seeWho, setSeeWho] = useState(false);
  const [leftOutList, setLeftOutList] = useState<LeftOutList[] | null>(null);
  const [leftOutError, setLeftOutError] = useState(false);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [send, setSend] = useState<SendState | null>(null);
  // The send request is in flight (see handleConfirmSend).
  const [starting, setStarting] = useState(false);
  // Off once the page is left, so its progress checks stop.
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);

  const filter = useMemo(() => memberFilterFromParams(new URLSearchParams(query ?? '')), [query]);
  // Every blast's title, for "Clicked a link in “…”" (the list below leaves some out).
  const [blastTitles, setBlastTitles] = useState<Record<string, string>>({});
  const summary = describeMemberFilter(filter, cities.find((c) => c.id === filter.cityId)?.name, filter.clickedBlast ? blastTitles[filter.clickedBlast] : undefined);
  const campaignId = selected && selected !== NEW ? selected : null;
  const dirty = JSON.stringify({ title, content }) !== savedSnapshot;

  function loadBlasts() {
    return fetch('/api/admin/campaigns').then((r) => r.json()).then((list: BlastOption[]) => {
      if (!Array.isArray(list)) return;
      setBlastTitles(Object.fromEntries(list.map((b) => [b.id, b.title])));
      // "Stop re-using" blasts that have been sent can't be sent again.
      setBlasts(list.filter((b) => b.reusable || !b.hasBeenSent));
    }).catch(() => setChooseFailed(true));
  }

  useEffect(() => {
    // Normalised, so only the Members screen's own filter fields come along.
    setQuery(memberFilterToParams(memberFilterFromParams(new URLSearchParams(window.location.search))).toString());
    setSavedList(savedMembersList());
    fetch('/api/cities').then((r) => r.json()).then((c) => setCities(Array.isArray(c) ? c : [])).catch(() => {});
    fetch('/api/admin/sms-credits').then((r) => r.json()).then((d) => setSmsCredits(typeof d?.credits === 'number' ? d.credits : null)).catch(() => {});
    loadBlasts();
  }, []);

  // How many of the filtered members this blast reaches, given its channels
  // and each member's own preferences — the same rules the send applies.
  useEffect(() => {
    if (query === null) return;
    const t = setTimeout(() => {
      setAudienceFailed(false);
      fetch('/api/admin/members/blast-audience', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query, sendEmail: content.sendEmail, sendSms: content.sendSms, ignorePreference: content.ignorePreference,
          excludeBooked: content.excludeBooked, excludeBookedEventId: content.excludeBookedEventId,
        }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => setAudience({ matching: d.matching, recipients: d.recipients, leftOut: Array.isArray(d.leftOut) ? d.leftOut : [] }))
        // An old count mustn't stay beside "Send to … members".
        .catch(() => { setAudience(null); setAudienceFailed(true); });
    }, 250);
    return () => clearTimeout(t);
  }, [recount, query, content.sendEmail, content.sendSms, content.ignorePreference, content.excludeBooked, content.excludeBookedEventId]);

  // "See who": the names behind the counts, for the same filter and settings.
  // Fetched again whenever those change while it's open.
  useEffect(() => {
    if (query === null || !seeWho) return;
    setLeftOutList(null);
    setLeftOutError(false);
    const t = setTimeout(() => {
      fetch('/api/admin/members/blast-audience', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query, sendEmail: content.sendEmail, sendSms: content.sendSms, ignorePreference: content.ignorePreference,
          excludeBooked: content.excludeBooked, excludeBookedEventId: content.excludeBookedEventId, details: true,
        }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => setLeftOutList(Array.isArray(d.leftOutMembers) ? d.leftOutMembers : []))
        .catch(() => setLeftOutError(true));
    }, 250);
    return () => clearTimeout(t);
  }, [seeWho, query, content.sendEmail, content.sendSms, content.ignorePreference, content.excludeBooked, content.excludeBookedEventId]);

  async function choose(id: string) {
    if (dirty && selected && !confirm('Discard your unsaved changes to this blast?')) return;
    setMessage(null);
    setSend(null);
    setSelected(id);
    // Emptied first: if the chosen one can't be loaded, the last one's words
    // mustn't be left there, to be saved over it.
    setTitle('');
    setContent(EMPTY);
    setSavedSnapshot(JSON.stringify({ title: '', content: EMPTY }));
    setChooseFailed(false);
    if (id === NEW || !id) return;
    setChoosing(true);
    const c = await fetch(`/api/admin/campaigns/${id}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    setChoosing(false);
    if (!c) { setSelected(''); setChooseFailed(true); return; }
    const loaded = blastContentFrom(c);
    setTitle(c.title);
    setContent(loaded);
    setSavedSnapshot(JSON.stringify({ title: c.title, content: loaded }));
  }

  /** Saves the content (and this filter as its recipients). Returns the blast id. */
  async function save(): Promise<string | null> {
    setSaving(true);
    setMessage(null);
    const body = { title, ...content, filter };
    const res = await fetch(campaignId ? `/api/admin/campaigns/${campaignId}` : '/api/admin/campaigns', {
      method: campaignId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res) { setMessage({ ok: false, text: NETWORK_ERROR }); return null; }
    if (!res.ok) {
      setMessage({ ok: false, text: typeof data.error === 'string' ? data.error : 'Please check the blast. A title and an email subject are needed.' });
      return null;
    }
    setSavedSnapshot(JSON.stringify({ title, content }));
    if (!campaignId) {
      await loadBlasts();
      setSelected(data.id);
    }
    return data.id as string;
  }

  async function handleSave() {
    if (await save()) setMessage({ ok: true, text: 'Blast saved.' });
  }

  async function handleConfirmSend() {
    setConfirming(false);
    // Shows "Sending…" from the click until the first progress check comes
    // back; without this nothing on screen said it was going.
    setStarting(true);
    setSend(null);
    let asked = false;
    try {
      const id = await save();
      if (!id) return;
      asked = true;
      const res = await fetch(`/api/admin/campaigns/${id}/send`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ ok: false, text: typeof data.error === 'string' ? data.error : 'The blast could not be sent.' });
        // A send of this blast already going shows its progress.
        const [latest] = await fetch(`/api/admin/campaigns/${id}/sends`).then((r) => r.json()).catch(() => []);
        if (latest && (latest.status === 'SENDING' || latest.status === 'PAUSED')) await pollSend(id);
        return;
      }
      await pollSend(id);
    } catch {
      // No answer to the send itself: it may have started all the same.
      setMessage({ ok: false, text: asked ? MAY_BE_GOING : 'The blast could not be sent. Check your connection and try again.' });
    } finally {
      setStarting(false);
    }
  }

  // The first batch goes out straight after the send starts; bigger lists
  // are carried on by the scheduled job, so keep checking until it's done.
  // A dropped connection doesn't stop the checks, for a minute.
  async function pollSend(id: string) {
    let list: unknown = null;
    for (let tries = 0; tries < 30 && here.current && !Array.isArray(list); tries++) {
      if (tries) await new Promise((next) => setTimeout(next, 2000));
      list = await fetch(`/api/admin/campaigns/${id}/sends`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    }
    if (!here.current) return;
    if (!Array.isArray(list)) { setSend(null); setMessage({ ok: false, text: MAY_BE_GOING }); return; }
    const latest = (list as SendState[])[0];
    if (!latest) return;
    setSend(latest);
    if (latest.status === 'SENDING') setTimeout(() => pollSend(id), 2000);
  }

  const previewHtml = useMemo(
    () => (content.sendEmail ? resolveCampaignEmailHtml(content, '#') : null),
    [content],
  );

  if (query === null) return <Loader />;
  const canSend = !!selected && (content.sendEmail || content.sendSms) && (audience?.recipients ?? 0) > 0 && !saving;
  // Back to the list that was left (same page and sort) when it had this
  // filter; otherwise this filter's first page.
  const backHref = backToMembersList(savedList, query);

  const reach = countOf(audience?.recipients ?? 0, 'member', 'members');
  const someLeftOut = !!audience && audience.recipients < audience.matching;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={backHref} className="!-mb-2.5">Back to members</BackLink>
      <TitleRow title="Blast filtered members" />

      <Card className="grid gap-x-11 gap-y-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-2 break-words leading-[1.45] text-ink-soft">
          <p><strong className="text-ink">Members currently selected:</strong> {audience ? audience.matching.toLocaleString() : '…'}</p>
          <p><strong className="text-ink">Filter currently applied:</strong> {summary.length ? summary.join(' · ') : 'none (every member)'}</p>
        </div>
        <Field label="Blast" className="!mb-0">
          <Select value={selected} onChange={(e) => choose(e.target.value)} disabled={choosing || saving || starting}>
            <option value="">Choose a blast…</option>
            <option value={NEW}>+ Start a new blast</option>
            {blasts.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title} ({b.blastStatus === 'UNUSED' ? 'unused' : b.blastStatus.toLowerCase()})
              </option>
            ))}
          </Select>
          <p className="mt-2 leading-[1.45] text-ink-soft">Picking a blast fills in its content below. Changes you make are saved to that blast.</p>
          {chooseFailed && <FormError className="mt-3">{NETWORK_ERROR}</FormError>}
        </Field>
      </Card>

      {choosing && <Loader label="Loading blast…" />}
      {selected && !choosing && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
          <section aria-label="The blast" className={FORM_PANEL}>
            <Field label="Title"><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <BlastFields value={content} onChange={(patch) => setContent((c) => ({ ...c, ...patch }))} />
          </section>

          <div className="flex min-w-0 flex-col gap-6">
            {previewHtml && (
              <Card>
                <h2 className="mb-4 text-h2-admin text-ink">Email preview</h2>
                {/* Sandboxed (EmailPreview): without it, a srcDoc frame runs any
                    script in the email as the logged-in admin, on this site. The
                    template escapes what it renders; the preview shouldn't rely on that. */}
                <EmailPreview html={previewHtml} className="h-[480px]" />
              </Card>
            )}

            <BlastTestSend
              campaignId={campaignId}
              content={{ subject: content.subject, heading: content.heading, freeText: content.freeText, eventDetailsText: content.eventDetailsText, bookingLink: content.bookingLink, photoUrl: content.photoUrl, venueLogoUrl: content.venueLogoUrl, smsBody: content.smsBody }}
            />

            {content.sendSms && <SmsCredits credits={smsCredits} />}

            <Card>
              <h2 className="mb-3 text-h2-admin text-ink">Send</h2>
              {audience ? (
                <div className="mb-4 leading-[1.45] text-ink-soft">
                  <p><strong className="text-violet">{audience.recipients.toLocaleString()}</strong> of the {countOf(audience.matching, 'filtered member', 'filtered members')} will receive this blast.</p>
                  {someLeftOut && (!content.sendEmail && !content.sendSms ? (
                    <p className="mt-1.5">Tick &ldquo;Send Email&rdquo; or &ldquo;Send SMS&rdquo; to choose how it goes out.</p>
                  ) : audience.leftOut.length > 0 && (
                    <p className="mt-1.5">
                      {leftOutSentence(audience.leftOut)}{' '}
                      <button type="button" onClick={() => setSeeWho(!seeWho)} aria-expanded={seeWho} className={linkClass}>{seeWho ? 'Hide' : 'See who'}</button>
                    </p>
                  ))}
                </div>
              ) : audienceFailed ? (
                <div className="mb-5">
                  <FormError className="mb-3">{NETWORK_ERROR}</FormError>
                  <Button type="button" variant="ghost" onClick={() => setRecount((n) => n + 1)}>Try again</Button>
                </div>
              ) : <LoadingNote className="mb-5">Counting who it reaches…</LoadingNote>}

              {/* Who's left out, under each reason. A name opens the member's
                  page in a new tab, so this blast isn't lost. */}
              {seeWho && someLeftOut && (content.sendEmail || content.sendSms) && (
                <div className="mb-5 max-h-[340px] overflow-y-auto rounded-tile border border-line leading-[1.45] text-ink-soft">
                  {leftOutError ? <FormError className="px-4 py-3">Couldn’t load the list. Please try again.</FormError>
                    : !leftOutList ? <LoadingNote className="px-4 py-3" /> : (
                      <>
                        <p className="px-4 py-3">A name opens the member’s page in a new tab, where you can check or change their details.</p>
                        {leftOutList.map((g) => (
                          <div key={g.key}>
                            <h3 className="border-y border-line bg-lilac px-4 py-2 font-bold text-ink">{leftOutPart(g)}</h3>
                            <ul className="divide-y divide-line">
                              {g.members.map((m) => (
                                <li key={m.id}>
                                  <a href={`/admin/members/${m.id}`} target="_blank" rel="noreferrer" className="block px-4 py-2.5 [overflow-wrap:anywhere] hover:bg-mist focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-violet">
                                    <span className="block font-bold text-ink">{m.name}</span>
                                    {m.email}{m.mobile ? ` · ${m.mobile}` : ''}
                                  </a>
                                </li>
                              ))}
                              {g.more > 0 && <li className="px-4 py-2.5">and {g.more.toLocaleString('en-AU')} more</li>}
                            </ul>
                          </div>
                        ))}
                      </>
                    )}
                </div>
              )}

              {message && (message.ok ? <FormSuccess className="mb-5">{message.text}</FormSuccess> : <FormError className="mb-5">{message.text}</FormError>)}
              {starting && <BlastSendProgress status="STARTING" total={audience?.recipients ?? 0} />}
              {send && !starting && (
                <BlastSendProgress status={send.status} sentCount={send.sentCount} failedCount={send.failedCount} total={send.totalRecipients}>
                  {campaignId && <Link href={`/admin/blasts/${campaignId}?tab=history`} className={linkClass}>View this blast&apos;s history</Link>}
                </BlastSendProgress>
              )}
              <div className="flex flex-wrap gap-2.5 [&>*]:flex-1">
                <Button type="button" variant="ghost" onClick={handleSave} disabled={saving || starting || !dirty} loading={saving && !starting}>
                  {saving ? 'Saving…' : dirty ? 'Save blast' : 'Saved'}
                </Button>
                <Button type="button" onClick={() => setConfirming(true)} disabled={!canSend || starting || send?.status === 'SENDING'} loading={starting} className="!flex-[2_1_180px]">
                  {!starting && <Icon name="send" size={19} />}Send to {reach}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* The last check before anything goes out. */}
      {confirming && audience && (
        <Modal title="Confirm and send" onClose={() => setConfirming(false)} wide>
          <p className="break-words leading-[1.55] text-ink-soft">
            &ldquo;{title}&rdquo; will be {content.sendEmail && content.sendSms ? 'emailed and texted' : content.sendEmail ? 'emailed' : 'texted'} to{' '}
            <strong className="text-ink">{reach}</strong> right now.{dirty ? ' Your changes are saved to the blast first.' : ''}
          </p>
          {previewHtml && <div className="mt-4"><EmailPreview html={previewHtml} className="h-[300px]" title="Final preview" /></div>}
          {content.sendSms && (
            <div className="mt-4">
              <h3 className="mb-2 text-title text-ink">Text message</h3>
              <TextMessage body={content.smsBody} />
            </div>
          )}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
            <Button type="button" onClick={handleConfirmSend}>Confirm &amp; Send Now</Button>
          </ModalActions>
        </Modal>
      )}
    </div>
  );
}
