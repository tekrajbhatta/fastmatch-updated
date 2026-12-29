'use client';

import { Suspense, useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { Field, Figure, Input, Select, Button, Card, Loader, BackLink, Tick, TitleRow } from '@/components/ui';
import { BlastPills, SendPill, SmsCredits, TextMessage } from '@/components/admin/blastLook';
import Gone from '@/components/admin/Gone';
import { ButtonLink, linkClass, tabClass, wordButtonClass } from '@/components/site/button';
import { FormError, Notice } from '@/components/site/form';
import { DetailRow, LoadingNote, NothingHere } from '@/components/site/layout';
import BlastTestSend from '@/components/BlastTestSend';
import BlastSendProgress, { blastOutcome, blastSoFar, MAY_BE_GOING } from '@/components/BlastSendProgress';
import { ProgressBar } from '@/components/Spinner';
import EmailPreview from '@/components/EmailPreview';
import Modal, { ModalActions } from '@/components/Modal';
import { countOf } from '@/lib/plural';
import { activityTime } from '@/lib/memberSort';
import { EVENT_TIME_ZONE } from '@/lib/datetime';
import { NETWORK_ERROR } from '@/lib/networkError';
import {
  boxesFromSavedFilter, filterWithBoxes, otherSavedFilterParts,
  CONTACT_METHODS, CONTACT_METHOD_LABELS, type SendTabBoxes,
} from '@/lib/campaigns/sendTabFilter';

interface Campaign {
  id: string; title: string; hasBeenSent: boolean; blastStatus: string; subject: string; sendEmail: boolean; sendSms: boolean;
  reusable: boolean; smsBody: string | null;
  // Who the next send goes to (see Campaign.filter).
  filter: unknown;
}
interface Send {
  id: string; status: string; sentCount: number; failedCount?: number; totalRecipients: number; startedAt: string;
  /** Members its email didn't reach because Mailgun kept saying "try again later". */
  emailFailedIds?: unknown;
  /** Set on a resend to those who missed out: the send it finishes. */
  retryOfId?: string | null;
}

/** How many a send's email missed (Mailgun kept refusing for now), for "Send to the N who missed out". */
const missedCount = (s: Send) => (Array.isArray(s.emailFailedIds) ? s.emailFailedIds.length : 0);
interface City { id: string; name: string; }
interface Clicks {
  members: number; clicks: number;
  links: { id: string; url: string; label: string; members: number; clicks: number }[];
  people: { memberId: string; name: string; email: string; link: string; clicks: number; firstClickedAt: string; lastClickedAt: string }[];
  more: number;
}
// Matches what POST /preview already returns (capped at 200 rows).
interface PreviewMember { id: string; name: string; email: string; mobile: string; gender: string; contactMethod: string; city: { name: string }; }

const TABS = { details: 'Preview', send: 'Send', history: 'History', clicks: 'Clicks' } as const;
type Tab = keyof typeof TABS;

function ViewBlastInner() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const asked = search.get('tab');
  const [tab, setTab] = useState<Tab>(asked && asked in TABS ? (asked as Tab) : 'details');
  // The Clicks tab (src/lib/blastLinks.ts): loaded when it's opened.
  const [clicks, setClicks] = useState<Clicks | null>(null);
  const [clicksFailed, setClicksFailed] = useState(false);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [gone, setGone] = useState<'missing' | 'unreachable' | null>(null);
  // Null until they're here: History mustn't say "No sends yet" when it only couldn't ask.
  const [sends, setSends] = useState<Send[] | null>(null);
  const [sendsFailed, setSendsFailed] = useState(false);
  const [cities, setCities] = useState<City[]>([]);
  // The Send tab's boxes, opened on the blast's saved filter, and the saved
  // filter itself (which may hold a Members-list search the tab has no box for).
  const [boxes, setBoxes] = useState<SendTabBoxes | null>(null);
  const [savedFilter, setSavedFilter] = useState<unknown>({});
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  // Members in the filter held back after the email check (not in the count).
  const [previewHeldBack, setPreviewHeldBack] = useState(0);
  // How many "Leave out members this blast has already been sent to" left out of that count.
  const [previewAlreadySent, setPreviewAlreadySent] = useState(0);
  const [previewMembers, setPreviewMembers] = useState<PreviewMember[]>([]);
  const [showMembers, setShowMembers] = useState(false);
  const [activeSend, setActiveSend] = useState<Send | null>(null);
  const [smsCredits, setSmsCredits] = useState<number | null>(null);
  const [renderedHtml, setRenderedHtml] = useState<string | null>(null);
  const [renderFailed, setRenderFailed] = useState(false);
  const [confirmingSend, setConfirmingSend] = useState(false);
  // Cancelling a send part-way asks first, in a box over the page.
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  // Pause or Resume is on its way.
  const [controlling, setControlling] = useState(false);
  // The send that has just COMPLETED, so the admin gets told it finished
  // instead of being left staring at "sending…".
  const [justSent, setJustSent] = useState<Send | null>(null);
  // The send whose progress is being shown, to say when it has finished.
  const watchedSend = useRef<string | null>(null);
  // Counts failed checks, so a dropped connection doesn't stop the updates.
  const [pollRetry, setPollRetry] = useState(0);
  // The send request is in flight (see handleConfirmSend).
  const [startingSend, setStartingSend] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  // Counting the filtered members (the Filter button).
  const [previewing, setPreviewing] = useState(false);
  // History's "Send to the N who missed out" asks first, then sends.
  const [confirmingMissed, setConfirmingMissed] = useState<Send | null>(null);
  const [sendingMissed, setSendingMissed] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  // "Stop re-using blast" asks first: it used to act on the first click.
  const [confirmingRetire, setConfirmingRetire] = useState(false);
  const [retireBusy, setRetireBusy] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  // Duplicate, "Stop re-using" or "Use again" didn't work.
  const [headError, setHeadError] = useState<string | null>(null);

  async function loadCampaign(): Promise<Campaign> {
    const r = await fetch(`/api/admin/campaigns/${id}`);
    if (!r.ok) throw new Error(String(r.status));
    const c: Campaign = await r.json();
    setCampaign(c);
    return c;
  }
  /**
   * The History list and the send in progress, if any. A send going when the
   * page opened (Gil left the page and came back) is shown with its live
   * progress, exactly as one started here; when the send being shown
   * finishes, it says so ("1,480 / 1,480 sent").
   */
  async function refreshSends(): Promise<boolean> {
    const data: unknown = await fetch(`/api/admin/campaigns/${id}/sends`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!Array.isArray(data)) return false;
    const list = data as Send[];
    setSends(list);
    setSendsFailed(false);
    const inFlight = list.find((s) => s.status === 'SENDING' || s.status === 'PAUSED') ?? null;
    setActiveSend(inFlight);
    if (inFlight) {
      watchedSend.current = inFlight.id;
    } else if (watchedSend.current) {
      const done = list.find((s) => s.id === watchedSend.current);
      watchedSend.current = null;
      if (done?.status === 'SENT') setJustSent(done);
    }
    return true;
  }

  // The real rendered email, via the same function the send loop uses.
  function loadRenderedPreview() {
    setRenderFailed(false);
    fetch(`/api/admin/campaigns/${id}/render-preview`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => setRenderedHtml(d.html))
      .catch(() => setRenderFailed(true));
  }
  function loadSends() {
    setSendsFailed(false);
    refreshSends().then((ok) => { if (!ok) setSendsFailed(true); });
  }
  function loadClicks() {
    setClicksFailed(false);
    fetch(`/api/admin/campaigns/${id}/clicks`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setClicks)
      .catch(() => setClicksFailed(true));
  }

  useEffect(() => {
    // The Send tab opens on the audience saved with the blast — it used to
    // open empty, and sending then replaced that audience with the blanks.
    loadCampaign().then((c) => {
      setSavedFilter(c.filter ?? {});
      setBoxes(boxesFromSavedFilter(c.filter));
    }).catch((e) => setGone(e instanceof Error && e.message === '404' ? 'missing' : 'unreachable'));
    loadSends(); loadRenderedPreview();
    fetch('/api/cities').then((r) => r.json()).then((c) => setCities(Array.isArray(c) ? c : [])).catch(() => {});
    // A number or nothing: an error reply (say the login ran out) has no credits, and the strip just stays hidden.
    fetch('/api/admin/sms-credits').then((r) => r.json()).then((d) => setSmsCredits(typeof d?.credits === 'number' ? d.credits : null)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // While a send is going, its numbers update every 2 seconds on every tab,
  // whether it was started on this page or was already going when it opened.
  useEffect(() => {
    if (activeSend?.status !== 'SENDING') return;
    const timer = setTimeout(() => {
      refreshSends().then((ok) => { if (!ok) setPollRetry((n) => n + 1); });
    }, 2000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSend, pollRetry]);

  useEffect(() => {
    if (tab === 'clicks') loadClicks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, id]);

  // Shared by preview and send so the count shown is built from exactly the
  // same filter that gets locked in: the saved filter with the boxes applied
  // (anything the tab has no box for, like a Members-list search, is kept).
  function currentFilterPayload() {
    return boxes ? filterWithBoxes(savedFilter, boxes) : savedFilter;
  }

  // Any change to who it goes to makes the last count out of date, so it's
  // cleared rather than left on screen to be confirmed.
  function clearCount() {
    setPreviewCount(null);
    setPreviewMembers([]);
    setShowMembers(false);
  }
  function changeBoxes(patch: Partial<SendTabBoxes>) {
    setBoxes((b) => (b ? { ...b, ...patch } : b));
    clearCount();
  }
  function removeSavedPart(key: string) {
    setSavedFilter((f: unknown) => {
      const next = { ...(f && typeof f === 'object' ? (f as Record<string, unknown>) : {}) };
      delete next[key];
      return next;
    });
    clearCount();
  }

  /** Counts the members the current boxes reach. Returns the count, or null if it couldn't. */
  async function handlePreview(): Promise<number | null> {
    setPreviewing(true);
    setSendError(null);
    try {
      const res = await fetch(`/api/admin/campaigns/${id}/preview`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filter: currentFilterPayload() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.count !== 'number') throw new Error();
      setPreviewCount(data.count);
      setPreviewHeldBack(typeof data.heldBack === 'number' ? data.heldBack : 0);
      setPreviewAlreadySent(typeof data.alreadySent === 'number' ? data.alreadySent : 0);
      setPreviewMembers(data.members ?? []);
      setShowMembers(false);
      return data.count;
    } catch {
      setSendError('Could not count the members. Check your connection and try again.');
      return null;
    } finally {
      setPreviewing(false);
    }
  }

  // "Send Blast Now" no longer sends immediately — it opens one final review
  // (the actual rendered content plus the exact filtered count) that has to
  // be explicitly confirmed. This is the "preview final time" step in the
  // requested flow: Save -> Preview -> edit -> filter members -> preview
  // final time -> send.
  //
  // Always counted afresh here, so the number confirmed is the number that go.
  async function handleSendBlastNowClick() {
    if (renderFailed) loadRenderedPreview();
    if ((await handlePreview()) === null) return;
    setConfirmingSend(true);
  }

  async function handleConfirmSend() {
    setConfirmingSend(false);
    setSendError(null);
    setJustSent(null);
    // From the click until the first progress check comes back, show that
    // it's sending. "Send Blast Now" is out of reach meanwhile, so it can't
    // be clicked twice (and the server refuses a second send while one is going).
    setStartingSend(true);
    let asked = false;
    try {
      const filterToSave = currentFilterPayload();
      const saved = await fetch(`/api/admin/campaigns/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filter: filterToSave }),
      });
      // Don't send to an audience that wasn't saved: the send reads the saved one.
      if (!saved.ok) {
        const data = await saved.json().catch(() => ({}));
        setSendError(typeof data.error === 'string' ? data.error : 'The blast could not be sent.');
        return;
      }
      setSavedFilter(filterToSave);
      asked = true;
      const res = await fetch(`/api/admin/campaigns/${id}/send`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      // A refused send (e.g. a blast set to stop re-using) used to vanish
      // silently, leaving the admin waiting for progress that never came.
      if (!res.ok) {
        setSendError(typeof data.error === 'string' ? data.error : 'The blast could not be sent.');
        // A send already going (or paused) shows with its Pause / Cancel buttons.
        await refreshSends();
        return;
      }
      // Its progress, updated every 2 seconds until it's done. It's going
      // even if that can't be asked just now.
      if (!(await refreshSends()) && typeof data.sendId === 'string') {
        watchedSend.current = data.sendId;
        setActiveSend({ id: data.sendId, status: 'SENDING', sentCount: 0, totalRecipients: Number(data.totalRecipients) || 0, startedAt: new Date().toISOString() });
      }
    } catch {
      // No answer to the send itself: it may have started all the same.
      setSendError(asked ? MAY_BE_GOING : 'The blast could not be sent. Check your connection and try again.');
      if (asked) refreshSends();
    } finally {
      setStartingSend(false);
    }
  }

  // Straight into editing the copy, as with Duplicate event.
  async function handleDuplicate() {
    setHeadError(null);
    setDuplicating(true);
    const res = await fetch(`/api/admin/campaigns/${id}/duplicate`, { method: 'POST' }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setDuplicating(false);
    if (!res) setHeadError(NETWORK_ERROR);
    else if (!res.ok) setHeadError(typeof data.error === 'string' ? data.error : 'Could not duplicate that blast.');
    else router.push(`/admin/blasts/${data.id}/edit`);
  }

  // "Stop re-using blast" (after confirming) and its undo, "Use again".
  async function setReusable(reusable: boolean) {
    setHeadError(null);
    setRetireBusy(true);
    const res = await fetch(`/api/admin/campaigns/${id}/${reusable ? 'reuse' : 'stop-reusing'}`, { method: 'POST' }).catch(() => null);
    if (res?.ok) await loadCampaign().catch(() => setCampaign((c) => c && { ...c, reusable }));
    setRetireBusy(false);
    if (!res?.ok) { setHeadError(res ? 'That couldn’t be changed. Please try again.' : NETWORK_ERROR); return; }
    setConfirmingRetire(false);
  }

  // The blast's email again to the members a send missed. The progress shows
  // on the Send tab, as for any send.
  async function handleSendMissed() {
    if (!confirmingMissed) return;
    setSendingMissed(true);
    setHistoryError(null);
    try {
      const res = await fetch(`/api/admin/campaigns/${id}/sends/${confirmingMissed.id}/missed`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHistoryError(typeof data.error === 'string' ? data.error : 'It could not be sent. Please try again.');
        await refreshSends();
        return;
      }
      setConfirmingMissed(null);
      setJustSent(null);
      setTab('send');
      await refreshSends();
    } catch {
      setHistoryError(MAY_BE_GOING);
      refreshSends();
    } finally {
      setSendingMissed(false);
    }
  }

  /** Pause, resume or cancel the send. Says so when that didn't get through: it's still as it was. */
  async function control(action: 'pause' | 'resume' | 'cancel'): Promise<string | null> {
    if (!activeSend) return null;
    const res = await fetch(`/api/admin/campaigns/${id}/sends/${activeSend.id}/${action}`, { method: 'POST' }).catch(() => null);
    await refreshSends();
    return res ? null : NETWORK_ERROR;
  }
  async function handlePauseOrResume(action: 'pause' | 'resume') {
    setSendError(null);
    setControlling(true);
    setSendError(await control(action));
    setControlling(false);
  }
  async function handleCancel() {
    if (!activeSend) return;
    setCancelError(null);
    setCancelling(true);
    const failed = await control('cancel');
    setCancelling(false);
    setCancelError(failed);
    if (!failed) setConfirmingCancel(false);
  }

  if (!campaign || !boxes) return gone ? <Gone what="blast" why={gone} /> : <Loader label="Loading blast…" />;
  // The send route refuses these (a retired blast can't be sent again).
  const retiredAndSent = !campaign.reusable && campaign.hasBeenSent;
  const savedParts = otherSavedFilterParts(savedFilter);
  const credits = <SmsCredits credits={smsCredits} />;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/admin/blasts" className="!-mb-2.5">Back to blasts</BackLink>
      <TitleRow title={campaign.title} pills={<BlastPills status={sends ? sends[0]?.status ?? 'UNUSED' : campaign.blastStatus} reusable={campaign.reusable} />}>
        {/* Both, always: a sent blast can be edited and sent again (Gil). */}
        <ButtonLink href={`/admin/blasts/${id}/edit`} variant="secondary" size="card"><Icon name="edit" size={19} className="max-sm:hidden" />Edit Blast</ButtonLink>
        <Button type="button" variant="ghost" onClick={handleDuplicate} disabled={duplicating} loading={duplicating}>
          {!duplicating && <Icon name="copy" size={19} className="max-sm:hidden" />}{duplicating ? 'Duplicating…' : 'Duplicate Blast'}
        </Button>
        {campaign.reusable ? (
          <Button type="button" variant="ghost" onClick={() => { setHeadError(null); setConfirmingRetire(true); }} className="max-sm:!basis-full"><Icon name="blocked" size={19} className="max-sm:hidden" />Stop re-using blast</Button>
        ) : (
          <Button type="button" variant="ghost" onClick={() => setReusable(true)} disabled={retireBusy} loading={retireBusy} className="max-sm:!basis-full">Use again</Button>
        )}
      </TitleRow>
      {headError && !confirmingRetire && <FormError>{headError}</FormError>}

      <nav aria-label="Blast" className="flex flex-wrap gap-1.5 sm:gap-2">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} aria-current={tab === t ? 'page' : undefined} className={tabClass(tab === t)}>{TABS[t]}</button>
        ))}
      </nav>

      {tab === 'details' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_1.42fr]">
          <div className="flex min-w-0 flex-col gap-6">
            <BlastTestSend campaignId={id} />
            <Card>
              <h2 className="mb-1 text-h2-admin text-ink">Blast details</h2>
              <dl className="divide-y divide-line">
                <DetailRow label="Send email?" value={campaign.sendEmail ? 'Yes' : 'No'} />
                <DetailRow label="Email subject" value={campaign.subject} />
                <DetailRow label="Send SMS?" value={campaign.sendSms ? 'Yes' : 'No'} />
              </dl>
            </Card>
            {campaign.sendSms && (
              <Card>
                <h2 className="text-h2-admin text-ink">Preview: the text message</h2>
                <p className="mb-4 mt-1.5 leading-[1.45] text-ink-soft">Exactly what members receive, opt-out line included.</p>
                <TextMessage body={campaign.smsBody ?? ''} />
              </Card>
            )}
            {credits}
          </div>
          <Card className="min-w-0">
            <h2 className="text-h2-admin text-ink">Preview: how it actually renders</h2>
            <p className="mb-4 mt-1.5 leading-[1.45] text-ink-soft">This is the real email, not a mockup. Edit the blast if anything here needs to change.</p>
            {/* Sandboxed (EmailPreview): without it, a srcDoc frame runs any
                script in the email as the logged-in admin, on this site. A pasted
                emailBody is sent exactly as written, so the preview can't assume
                it's harmless. */}
            {renderedHtml ? <EmailPreview html={renderedHtml} className="h-[520px] lg:h-[880px]" />
              : renderFailed ? <Retry onRetry={loadRenderedPreview} />
              : <Loader label="Loading preview…" className="py-8" />}
          </Card>
        </div>
      )}

      {tab === 'send' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
          <Card className="min-w-0">
            <h2 className="text-h2-admin text-ink">Select members</h2>
            <p className="mb-5 mt-1.5 leading-[1.45] text-ink-soft">&ldquo;Email and SMS&rdquo; and &ldquo;SMS&rdquo; are different. Select both if you want to reach everyone who can receive SMS.</p>
            <div className="grid grid-cols-2 gap-x-4">
              <Field label="Age from"><Input type="number" min={0} value={boxes.ageMin} onChange={(e) => changeBoxes({ ageMin: e.target.value })} /></Field>
              <Field label="Age to"><Input type="number" min={0} value={boxes.ageMax} onChange={(e) => changeBoxes({ ageMax: e.target.value })} /></Field>
              <Field label="Gender">
                <Select value={boxes.gender} onChange={(e) => changeBoxes({ gender: e.target.value as SendTabBoxes['gender'] })}>
                  <option value="">Any</option><option value="MALE">Male</option><option value="FEMALE">Female</option>
                </Select>
              </Field>
              <Field label="City">
                <Select value={boxes.cityId} onChange={(e) => changeBoxes({ cityId: e.target.value })}>
                  <option value="">All</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
            </div>
            {/* The day they joined, on Sydney's clock. Either can be left empty.
                One above the other where a date wouldn't fit in half the width. */}
            <div className="grid gap-x-3 [grid-template-columns:repeat(auto-fit,minmax(min(148px,100%),1fr))]">
              <Field label="Joined from"><Input type="date" className="!px-2.5" value={boxes.joinedFrom} onChange={(e) => changeBoxes({ joinedFrom: e.target.value })} /></Field>
              <Field label="Joined to"><Input type="date" className="!px-2.5" value={boxes.joinedTo} onChange={(e) => changeBoxes({ joinedTo: e.target.value })} /></Field>
            </div>
            {/* Ticks, not a dropdown, so "select both" above can be followed.
                None ticked: any. */}
            <fieldset className="mb-4 min-w-0">
              <legend className="font-bold leading-[1.2] text-ink">Contact method</legend>
              <div className="flex flex-wrap gap-x-6">
                {CONTACT_METHODS.map((m) => (
                  <Tick key={m} label={CONTACT_METHOD_LABELS[m]} checked={boxes.contactMethods.includes(m)}
                    onChange={(e) => changeBoxes({
                      contactMethods: e.target.checked ? [...boxes.contactMethods, m] : boxes.contactMethods.filter((x) => x !== m),
                    })} />
                ))}
              </div>
              <p className="leading-[1.45] text-ink-soft">How each member asked to be contacted. Leave all unticked for any.</p>
            </fieldset>
            {/* Once the blast has gone out (or the box is already ticked): who it reached is recorded (BlastRecipient). */}
            {((sends?.length ?? 0) > 0 || boxes.leaveOutSent) && (
              <Tick className="mb-4" checked={boxes.leaveOutSent} onChange={(e) => changeBoxes({ leaveOutSent: e.target.checked })}
                label="Leave out members this blast has already been sent to"
                hint="Anyone an earlier send of this blast reached, by email or text. Members it didn't reach (an email that failed, or someone left out at the time) still get it. It stays ticked for this blast until you untick it." />
            )}
            {savedParts.map((part) => (
              <div key={part.key} className="mb-4 flex flex-wrap items-center justify-between gap-x-4 rounded-tile bg-lilac py-2 pl-4 pr-2 leading-[1.45] text-ink-soft">
                <p className="min-w-0 flex-[1_1_220px] break-words py-1">Also saved with this blast (from the Members list): <strong className="text-ink">{part.label}</strong></p>
                <button type="button" onClick={() => removeSavedPart(part.key)} className={`${wordButtonClass()} max-sm:-ml-2`}>Remove</button>
              </div>
            ))}
            <Button type="button" variant="ghost" onClick={handlePreview} disabled={previewing} loading={previewing} className="max-sm:w-full">
              {!previewing && <Icon name="filters" size={19} />}Filter
            </Button>
          </Card>

          <div className="flex min-w-0 flex-col gap-6">
            <Card>
              <h2 className="mb-3 text-h2-admin text-ink">Send</h2>
              {previewCount === null ? (
                <p className="mb-5 leading-[1.45] text-ink-soft">&ldquo;Filter&rdquo; counts who it reaches. &ldquo;Send Blast Now&rdquo; counts them again and shows you the blast first: nothing goes out until you confirm.</p>
              ) : (
                <div className="mb-5 rounded-tile bg-lilac px-4 py-3 leading-[1.45] text-ink-soft">
                  <div className="flex flex-wrap items-center justify-between gap-x-3">
                    <p role="status" className="py-1.5 text-title text-plum">{countOf(previewCount, 'member', 'members')} filtered</p>
                    {previewCount > 0 && (
                      <button type="button" onClick={() => setShowMembers(!showMembers)} aria-expanded={showMembers} className={`${wordButtonClass()} -mr-2`}>{showMembers ? 'Hide' : 'Show'}</button>
                    )}
                  </div>
                  {previewHeldBack > 0 && (
                    <p className="pb-1">Not counted: {countOf(previewHeldBack, 'member', 'members')} held back, as the November email check couldn&apos;t confirm their address.</p>
                  )}
                  {previewAlreadySent > 0 && (
                    <p className="pb-1">Left out: {countOf(previewAlreadySent, 'member', 'members')} this blast has already been sent to.</p>
                  )}
                  {showMembers && (
                    <ul tabIndex={0} aria-label="Filtered members" className="mb-1.5 mt-2 max-h-[340px] divide-y divide-line overflow-y-auto rounded-tile border border-line bg-white focus-ring">
                      {previewMembers.map((m) => (
                        <li key={m.id} className="px-4 py-2.5 [overflow-wrap:anywhere]">
                          <span className="block font-bold text-ink">{m.name}</span>
                          {[m.email, m.mobile, m.city?.name].filter(Boolean).join(' · ')}
                        </li>
                      ))}
                      {/* The preview API caps at 200 rows. */}
                      {previewMembers.length < previewCount && <li className="px-4 py-2.5">Showing first {previewMembers.length} of {previewCount.toLocaleString('en-AU')}.</li>}
                    </ul>
                  )}
                </div>
              )}

              {sendError && <FormError className="mb-5">{sendError}</FormError>}
              {retiredAndSent && !activeSend && (
                <div className="mb-5"><Notice>This blast is retired, so it can&apos;t be sent again. Press &ldquo;Use again&rdquo; at the top to send it.</Notice></div>
              )}
              {startingSend ? (
                <BlastSendProgress status="STARTING" total={previewCount ?? 0} />
              ) : (
                <>
                  {justSent && !activeSend && (
                    <BlastSendProgress status="SENT" sentCount={justSent.sentCount} failedCount={justSent.failedCount} total={justSent.totalRecipients} />
                  )}
                  {activeSend ? (
                    <BlastSendProgress status={activeSend.status} sentCount={activeSend.sentCount} failedCount={activeSend.failedCount} total={activeSend.totalRecipients}>
                      <div className="flex flex-wrap justify-center gap-2.5">
                        {activeSend.status === 'SENDING' && <Button type="button" variant="ghost" onClick={() => handlePauseOrResume('pause')} disabled={controlling} loading={controlling}>Pause</Button>}
                        {activeSend.status === 'PAUSED' && <Button type="button" onClick={() => handlePauseOrResume('resume')} disabled={controlling} loading={controlling}>Resume</Button>}
                        <Button type="button" variant="danger" onClick={() => { setCancelError(null); setConfirmingCancel(true); }}>Cancel</Button>
                      </div>
                    </BlastSendProgress>
                  ) : (
                    // Greyed out once the send has finished, so it's clear the blast
                    // has just gone and it isn't sent twice by mistake. Reopening
                    // the blast starts afresh, ready to send again.
                    <Button type="button" onClick={handleSendBlastNowClick} disabled={previewing || !!justSent || retiredAndSent} loading={previewing} className="w-full">
                      {!previewing && <Icon name="send" size={19} />}Send Blast Now
                    </Button>
                  )}
                </>
              )}
            </Card>
            {credits}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <>
          {historyError && !confirmingMissed && <FormError>{historyError}</FormError>}
          {!sends ? (sendsFailed ? <Card><Retry onRetry={loadSends} /></Card> : <Loader label="Loading history…" />)
            : sends.length === 0 ? <NothingHere title="No sends yet" action={<Button type="button" onClick={() => setTab('send')}>Go to Send</Button>} />
            : (
              <ul className={ROWS}>
                {sends.map((s) => {
                  const missed = missedCount(s);
                  const going = s.status === 'SENDING' || s.status === 'PAUSED';
                  // Offered once per send, and not while another send is going.
                  const canResend = missed > 0 && !sends.some((x) => x.retryOfId === s.id) && !going && !activeSend;
                  return (
                    <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-3 px-5 py-4 sm:gap-x-6 sm:px-6">
                      <div className="min-w-0 flex-[1_1_170px]">
                        <p className="font-bold text-ink">{new Date(s.startedAt).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
                        {s.retryOfId && <p>Email to those who missed out on an earlier send</p>}
                        {/* Failures used to be counted as sent. */}
                        <p className={s.failedCount ? 'font-semibold text-error' : ''}>
                          {s.failedCount ? blastOutcome(s.sentCount - s.failedCount, s.failedCount) : blastSoFar(s.sentCount, s.totalRecipients)}
                        </p>
                      </div>
                      {canResend && (
                        <Button type="button" variant="ghost" size="sm" onClick={() => { setHistoryError(null); setConfirmingMissed(s); }} className="max-sm:order-last max-sm:w-full">
                          Send to the {countOf(missed, 'member', 'members')} who missed out
                        </Button>
                      )}
                      <SendPill status={s.status} />
                      {/* Still going: its progress, updated every 2 seconds (refreshSends). */}
                      {going && (
                        <div className="w-full">
                          <ProgressBar value={s.sentCount} max={Math.max(s.totalRecipients, 1)} label="Blast sending progress" barClassName={s.status === 'PAUSED' ? 'bg-field' : 'bg-violet'} />
                          <p className="mt-2">
                            {s.status === 'PAUSED' ? 'Paused. ' : 'Sending now: this updates as it goes. '}
                            <button type="button" onClick={() => setTab('send')} className={linkClass}>{s.status === 'PAUSED' ? 'Resume or cancel it on the Send tab' : 'Pause or cancel it on the Send tab'}</button>
                          </p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          {credits}
        </>
      )}

      {tab === 'clicks' && (
        <>
          {clicksFailed ? <Card><FormError className="mb-4">The clicks couldn&apos;t be loaded.</FormError><Button type="button" variant="ghost" onClick={loadClicks}>Try again</Button></Card>
            : !clicks ? <Loader label="Loading clicks…" /> : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Figure icon="users" value={clicks.members.toLocaleString('en-AU')} label="Members who clicked" />
                  <Figure icon="link" value={clicks.clicks.toLocaleString('en-AU')} label="Clicks in all" />
                </div>
                <Notice>
                  Clicks on this blast&apos;s links to pages on fastmatch.com.au, in emails sent from 1 December 2026. Unsubscribe and &ldquo;Update your details&rdquo; aren&apos;t counted,
                  nor are links to other websites. A few clicks may be a company&apos;s email security checking a link before the person sees it.
                </Notice>
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_1.42fr]">
                  <section aria-labelledby="links-title" className="min-w-0">
                    <h2 id="links-title" className="mb-3 text-h2-admin text-ink">Links</h2>
                    <ul className={ROWS}>
                      {clicks.links.length === 0 && <li className={ROW}>No tracked links yet: they&apos;re set up when the blast is next sent.</li>}
                      {clicks.links.map((l) => (
                        <li key={l.id} className={ROW}>
                          <a href={l.url} target="_blank" rel="noopener noreferrer" className={`${NAME} flex-[1_1_200px]`}>{l.label}</a>
                          <span>{countOf(l.members, 'member', 'members')} · {countOf(l.clicks, 'click', 'clicks')}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section aria-labelledby="people-title" className="min-w-0">
                    <h2 id="people-title" className="mb-3 text-h2-admin text-ink">Who clicked</h2>
                    <ul className={ROWS}>
                      {clicks.people.length === 0 && <li className={ROW}>Nobody yet.</li>}
                      {clicks.people.map((p) => (
                        <li key={`${p.memberId}-${p.link}`} className={ROW}>
                          <div className="min-w-0 flex-[1_1_260px] [overflow-wrap:anywhere]">
                            <a href={`/admin/members/${p.memberId}`} className={NAME}>{p.name}</a>
                            <p>{p.email} · {p.link}</p>
                          </div>
                          <div className="sm:text-right">
                            <p className="font-bold text-ink">{p.clicks === 1 ? 'Clicked once' : `Clicked ${p.clicks} times`}</p>
                            <p>Last {activityTime(p.lastClickedAt, EVENT_TIME_ZONE)}{p.clicks > 1 && <> · first {activityTime(p.firstClickedAt, EVENT_TIME_ZONE)}</>}</p>
                          </div>
                        </li>
                      ))}
                      {clicks.more > 0 && <li className={ROW}>And {clicks.more.toLocaleString('en-AU')} more, clicked earlier.</li>}
                    </ul>
                  </section>
                </div>
              </>
            )}
          {credits}
        </>
      )}

      {/* It used to act on the first click. */}
      {confirmingRetire && campaign.reusable && (
        <Modal title="Stop re-using this blast?" onClose={() => { setHeadError(null); setConfirmingRetire(false); }} busy={retireBusy}>
          <p className="leading-[1.55] text-ink-soft">
            Once it has been sent it can&apos;t be sent again, and it&apos;s left out of &ldquo;Blast filtered members&rdquo;.
            Its history is kept, and &ldquo;Use again&rdquo; undoes this.
          </p>
          {headError && <FormError className="mt-4">{headError}</FormError>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => { setHeadError(null); setConfirmingRetire(false); }} disabled={retireBusy}>Keep using it</Button>
            <Button type="button" variant="danger" onClick={() => setReusable(false)} disabled={retireBusy} loading={retireBusy}>Stop re-using</Button>
          </ModalActions>
        </Modal>
      )}
      {/* Final confirmation — the "preview final time" step. Shows the same
          rendered email plus the exact locked-in count, and requires an
          explicit second click before anything actually sends. */}
      {confirmingSend && (
        <Modal title="Confirm and send" onClose={() => setConfirmingSend(false)} wide>
          <p className="leading-[1.55] text-ink-soft">
            This will send to <strong className="text-ink">{countOf(previewCount ?? 0, 'member', 'members')}</strong> right now. This is the last chance to check before it goes out.
          </p>
          {campaign.sendEmail && (
            <div className="mt-4">
              {renderedHtml ? <EmailPreview html={renderedHtml} className="h-[300px]" title="Final preview" />
                : renderFailed ? <Retry onRetry={loadRenderedPreview} /> : <LoadingNote>Loading preview…</LoadingNote>}
            </div>
          )}
          {campaign.sendSms && (
            <div className="mt-4">
              <h3 className="mb-2 font-bold text-ink">Text message</h3>
              <TextMessage body={campaign.smsBody ?? ''} />
            </div>
          )}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setConfirmingSend(false)}>Cancel</Button>
            <Button type="button" onClick={handleConfirmSend}>Confirm &amp; Send Now</Button>
          </ModalActions>
        </Modal>
      )}
      {confirmingMissed && (
        <Modal title="Send to those who missed out?" onClose={() => setConfirmingMissed(null)} busy={sendingMissed}>
          <p className="leading-[1.55] text-ink-soft">
            This sends the blast&apos;s email, as it is now, to the {countOf(missedCount(confirmingMissed), 'member', 'members')} it
            didn&apos;t reach on {new Date(confirmingMissed.startedAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })} because
            the mail server was busy. No text message goes. Anyone who has unsubscribed or bounced since is left out.
          </p>
          {historyError && <FormError className="mt-4">{historyError}</FormError>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setConfirmingMissed(null)} disabled={sendingMissed}>Cancel</Button>
            <Button type="button" onClick={handleSendMissed} disabled={sendingMissed} loading={sendingMissed}>Send now</Button>
          </ModalActions>
        </Modal>
      )}
      {confirmingCancel && (
        <Modal title="Cancel this send?" onClose={() => setConfirmingCancel(false)} busy={cancelling}>
          <p className="leading-[1.55] text-ink-soft">The members not reached yet won&apos;t get it, and a cancelled send can&apos;t be resumed.</p>
          {cancelError && <FormError className="mt-4">{cancelError}</FormError>}
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setConfirmingCancel(false)} disabled={cancelling}>Keep sending</Button>
            <Button type="button" variant="danger" onClick={handleCancel} disabled={cancelling} loading={cancelling}>Yes, cancel the send</Button>
          </ModalActions>
        </Modal>
      )}
    </div>
  );
}

// Rows in one white card, with a line between them.
const ROWS = 'divide-y divide-line rounded-admin border border-line bg-white leading-[1.45] text-ink-soft shadow-flat';
const ROW = 'flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-5 py-3.5 sm:px-6';
const NAME = 'min-w-0 break-words rounded-sm font-bold text-ink underline-offset-4 hover:text-violet hover:underline focus-ring';

/** One part of the page couldn't be loaded: just that part again. */
function Retry({ onRetry }: { onRetry: () => void }) {
  return (
    <div>
      <FormError className="mb-4">{NETWORK_ERROR}</FormError>
      <Button type="button" variant="ghost" onClick={onRetry}>Try again</Button>
    </div>
  );
}

// useSearchParams() forces client-side rendering, which Next requires to sit
// behind a Suspense boundary — without one, `next build` fails prerendering.
export default function ViewBlastPage() {
  return (
    <Suspense fallback={null}>
      <ViewBlastInner />
    </Suspense>
  );
}
