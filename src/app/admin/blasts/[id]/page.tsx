'use client';

import { Suspense, useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { Field, Input, Select, Button, Card, Badge, Loader, BackLink } from '@/components/ui';
import BlastTestSend from '@/components/BlastTestSend';
import BlastSendProgress, { blastOutcome } from '@/components/BlastSendProgress';
import { ProgressBar } from '@/components/Spinner';
import SmsCounter from '@/components/SmsCounter';
import EmailPreview from '@/components/EmailPreview';
import Modal from '@/components/Modal';
import { withOptOut } from '@/lib/sms/optOut';
import { countOf } from '@/lib/plural';
import { activityTime } from '@/lib/memberSort';
import { EVENT_TIME_ZONE } from '@/lib/datetime';
import {
  boxesFromSavedFilter, filterWithBoxes, otherSavedFilterParts,
  CONTACT_METHODS, CONTACT_METHOD_LABELS, type SendTabBoxes,
} from '@/lib/campaigns/sendTabFilter';

interface Campaign {
  id: string; title: string; hasBeenSent: boolean; subject: string; sendEmail: boolean; sendSms: boolean;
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

function ViewBlastInner() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<'details' | 'send' | 'history' | 'clicks'>((search.get('tab') as any) ?? 'details');
  // The Clicks tab (src/lib/blastLinks.ts): loaded when it's opened.
  const [clicks, setClicks] = useState<Clicks | null>(null);
  const [clicksFailed, setClicksFailed] = useState(false);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [sends, setSends] = useState<Send[]>([]);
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
  const [confirmingSend, setConfirmingSend] = useState(false);
  // Cancelling a send part-way asks first, in a box over the page.
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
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

  function loadCampaign() {
    return fetch(`/api/admin/campaigns/${id}`).then((r) => r.json()).then((c: Campaign) => {
      setCampaign(c);
      return c;
    });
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
    fetch(`/api/admin/campaigns/${id}/render-preview`).then((r) => r.json()).then((d) => setRenderedHtml(d.html));
  }

  useEffect(() => {
    // The Send tab opens on the audience saved with the blast — it used to
    // open empty, and sending then replaced that audience with the blanks.
    loadCampaign().then((c) => {
      setSavedFilter(c.filter ?? {});
      setBoxes(boxesFromSavedFilter(c.filter));
    });
    refreshSends(); loadRenderedPreview();
    fetch('/api/cities').then((r) => r.json()).then(setCities);
    // A number or nothing: an error reply (say the login ran out) has no credits, and the strip just stays hidden.
    fetch('/api/admin/sms-credits').then((r) => r.json()).then((d) => setSmsCredits(typeof d?.credits === 'number' ? d.credits : null)).catch(() => {});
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
    if (tab !== 'clicks') return;
    setClicksFailed(false);
    fetch(`/api/admin/campaigns/${id}/clicks`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setClicks)
      .catch(() => setClicksFailed(true));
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
      // Its progress, updated every 2 seconds until it's done.
      await refreshSends();
    } catch {
      setSendError('The blast could not be sent. Check your connection and try again.');
    } finally {
      setStartingSend(false);
    }
  }

  // Straight into editing the copy, as with Duplicate event.
  async function handleDuplicate() {
    const res = await fetch(`/api/admin/campaigns/${id}/duplicate`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) router.push(`/admin/blasts/${data.id}/edit`);
  }

  // "Stop re-using blast" (after confirming) and its undo, "Use again".
  async function setReusable(reusable: boolean) {
    setRetireBusy(true);
    try {
      await fetch(`/api/admin/campaigns/${id}/${reusable ? 'reuse' : 'stop-reusing'}`, { method: 'POST' });
      await loadCampaign();
      setConfirmingRetire(false);
    } finally {
      setRetireBusy(false);
    }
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
      setHistoryError('It could not be sent. Check your connection and try again.');
    } finally {
      setSendingMissed(false);
    }
  }

  async function handlePause() {
    if (!activeSend) return;
    await fetch(`/api/admin/campaigns/${id}/sends/${activeSend.id}/pause`, { method: 'POST' });
    await refreshSends();
  }
  async function handleResume() {
    if (!activeSend) return;
    await fetch(`/api/admin/campaigns/${id}/sends/${activeSend.id}/resume`, { method: 'POST' });
    await refreshSends();
  }
  async function handleCancel() {
    if (!activeSend) return;
    setCancelling(true);
    await fetch(`/api/admin/campaigns/${id}/sends/${activeSend.id}/cancel`, { method: 'POST' }).catch(() => null);
    setCancelling(false);
    setConfirmingCancel(false);
    await refreshSends();
  }

  if (!campaign || !boxes) return <Loader label="Loading blast…" />;
  // The send route refuses these (a retired blast can't be sent again).
  const retiredAndSent = !campaign.reusable && campaign.hasBeenSent;
  const savedParts = otherSavedFilterParts(savedFilter);

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink href="/admin/blasts">Back to blasts</BackLink>
      <h1 className="mb-2 flex flex-wrap items-center gap-2 text-2xl font-extrabold text-ink">
        {campaign.title}
        {!campaign.reusable && <Badge tone="muted">Retired</Badge>}
      </h1>

      <div className="mb-4 flex gap-3 text-sm">
        {/* Both, always: a sent blast can be edited and sent again (Gil). */}
        <button onClick={() => router.push(`/admin/blasts/${id}/edit`)} className="font-bold text-plum underline">Edit Blast</button>
        <button onClick={handleDuplicate} className="font-bold text-plum underline">Duplicate Blast</button>
        {campaign.reusable ? (
          <button onClick={() => setConfirmingRetire(true)} className="font-bold text-plum underline">Stop re-using blast</button>
        ) : (
          <button onClick={() => setReusable(true)} disabled={retireBusy} className="font-bold text-plum underline disabled:opacity-50">Use again</button>
        )}
      </div>

      {confirmingRetire && campaign.reusable && (
        <div role="alertdialog" className="mb-4 rounded-lg border border-coral/30 bg-coral/5 p-4 text-sm">
          <p className="mb-3 text-ink">
            Stop re-using this blast? Once it has been sent it can&apos;t be sent again, and it&apos;s left out of
            &ldquo;Blast filtered members&rdquo;. Its history is kept, and &ldquo;Use again&rdquo; undoes this.
          </p>
          <div className="flex gap-2">
            <Button variant="danger" onClick={() => setReusable(false)} disabled={retireBusy} loading={retireBusy}>Stop re-using</Button>
            <Button variant="ghost" onClick={() => setConfirmingRetire(false)} disabled={retireBusy}>Keep using it</Button>
          </div>
        </div>
      )}

      <div className="mb-4 flex gap-2">
        {(['details', 'send', 'history', 'clicks'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${tab === t ? 'bg-plum text-white' : 'bg-plum/10 text-plum'}`}>
            {t === 'details' ? 'Preview' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'details' && (
        <Card>
          <div className="mb-4 border-b border-ink/5 pb-2">
            <BlastTestSend campaignId={id} />
          </div>
          <Row label="Send Email?" value={campaign.sendEmail ? 'Yes' : 'No'} />
          <Row label="Email subject" value={campaign.subject} />
          <Row label="Send SMS?" value={campaign.sendSms ? 'Yes' : 'No'} />

          {/* The text exactly as members get it, so its wording and cost can
              be checked before sending. */}
          {campaign.sendSms && (
            <>
              <div className="mt-5 text-sm font-extrabold text-ink">Preview: the text message</div>
              <p className="mb-2 text-xs text-ink/50">Exactly what members receive, opt-out line included.</p>
              <div className="mb-1 whitespace-pre-wrap rounded-lg border border-ink/10 bg-cream/40 p-3 text-sm text-ink">
                {withOptOut(campaign.smsBody ?? '') || <span className="text-ink/40">No message yet. Add one with Edit Blast.</span>}
              </div>
              <SmsCounter body={campaign.smsBody ?? ''} />
            </>
          )}

          <div className="mt-5 text-sm font-extrabold text-ink">Preview: how it actually renders</div>
          <p className="mb-2 text-xs text-ink/50">This is the real email, not a mockup. Edit the blast if anything here needs to change.</p>
          {/* Sandboxed (EmailPreview): without it, a srcDoc frame runs any
              script in the email as the logged-in admin, on this site. A pasted
              emailBody is sent exactly as written, so the preview can't assume
              it's harmless. */}
          {renderedHtml ? (
            <EmailPreview html={renderedHtml} className="h-[420px] w-full rounded-lg border border-ink/10 bg-white" />
          ) : (
            <Loader label="Loading preview…" className="py-8" />
          )}
        </Card>
      )}

      {smsCredits !== null && (
        <div className="mb-4 rounded-lg bg-amber/10 p-3 text-center text-sm text-amber">
          SMS provider indicates {smsCredits.toLocaleString()} credits remaining (not a dollar value).
        </div>
      )}

      {tab === 'send' && (
        <Card>
          <div className="mb-2 text-sm font-extrabold text-ink">Select members</div>
          <p className="mb-4 text-sm text-ink/60">"Email and SMS" and "SMS" are different. Select both if you want to reach everyone who can receive SMS.</p>
          <div className="grid grid-cols-2 gap-3">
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
            {/* The day they joined, on Sydney's clock. Either can be left empty. */}
            <Field label="Joined from"><Input type="date" aria-label="Joined from" value={boxes.joinedFrom} onChange={(e) => changeBoxes({ joinedFrom: e.target.value })} /></Field>
            <Field label="Joined to"><Input type="date" aria-label="Joined to" value={boxes.joinedTo} onChange={(e) => changeBoxes({ joinedTo: e.target.value })} /></Field>
          </div>
          {/* Ticks, not a dropdown, so "select both" above can be followed.
              None ticked: any. */}
          <Field label="Contact method">
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink">
              {CONTACT_METHODS.map((m) => (
                <label key={m} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={boxes.contactMethods.includes(m)}
                    onChange={(e) => changeBoxes({
                      contactMethods: e.target.checked ? [...boxes.contactMethods, m] : boxes.contactMethods.filter((x) => x !== m),
                    })}
                  />
                  {CONTACT_METHOD_LABELS[m]}
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink/50">How each member asked to be contacted. Leave all unticked for any.</p>
          </Field>
          {campaign.sendEmail && (
            <label className="mb-4 flex items-start gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={boxes.includeHeldBack}
                onChange={(e) => changeBoxes({ includeHeldBack: e.target.checked })}
              />
              <span>
                Also send to addresses the email check couldn&apos;t confirm
                <span className="mt-0.5 block text-xs text-ink/50">
                  Held back after the November email check: it couldn&apos;t tell whether they still work (BigPond addresses can&apos;t be checked at all).
                  Tick it to try a small group; it&apos;s unticked again for the next send.
                </span>
              </span>
            </label>
          )}
          {/* Once the blast has gone out (or the box is already ticked): who it reached is recorded (BlastRecipient). */}
          {(sends.length > 0 || boxes.leaveOutSent) && (
            <label className="mb-4 flex items-start gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={boxes.leaveOutSent}
                onChange={(e) => changeBoxes({ leaveOutSent: e.target.checked })}
              />
              <span>
                Leave out members this blast has already been sent to
                <span className="mt-0.5 block text-xs text-ink/50">
                  Anyone an earlier send of this blast reached, by email or text. Members it didn&apos;t reach (an email that failed, or someone left out at the time) still get it.
                  It stays ticked for this blast until you untick it.
                </span>
              </span>
            </label>
          )}
          {savedParts.map((part) => (
            <div key={part.key} className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-cream/60 px-3 py-2 text-sm">
              <span className="text-ink/70">Also saved with this blast (from the Members list): <b className="text-ink">{part.label}</b></span>
              <button onClick={() => removeSavedPart(part.key)} className="shrink-0 text-xs font-bold text-plum underline">Remove</button>
            </div>
          ))}
          <Button variant="ghost" onClick={handlePreview} disabled={previewing} loading={previewing} className="mb-4 w-full">Filter</Button>
          {previewCount !== null && (
            <div className="mb-4 rounded-lg bg-plum/10 p-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-plum">{countOf(previewCount, 'member', 'members')} filtered</span>
                {previewCount > 0 && (
                  <button onClick={() => setShowMembers(!showMembers)} className="text-xs font-bold text-plum underline">
                    {showMembers ? 'Hide' : 'Show'}
                  </button>
                )}
              </div>
              {previewHeldBack > 0 && (
                <p className="mt-1 text-xs text-ink/60">
                  Not counted: {countOf(previewHeldBack, 'member', 'members')} the email check couldn&apos;t confirm (held back).
                </p>
              )}
              {previewAlreadySent > 0 && (
                <p className="mt-1 text-xs text-ink/60">
                  Left out: {countOf(previewAlreadySent, 'member', 'members')} this blast has already been sent to.
                </p>
              )}
              {showMembers && (
                <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-plum/10 bg-white">
                  {previewMembers.map((m) => (
                    <div key={m.id} className="border-b border-ink/5 px-3 py-2 text-xs last:border-0">
                      <span className="font-bold text-ink">{m.name}</span>
                      <span className="text-ink/50"> · {m.email} · {m.mobile} · {m.city?.name}</span>
                    </div>
                  ))}
                  {/* The preview API caps at 200 rows. */}
                  {previewMembers.length < (previewCount ?? 0) && (
                    <div className="px-3 py-2 text-xs text-ink/40">Showing first {previewMembers.length} of {previewCount}.</div>
                  )}
                </div>
              )}
            </div>
          )}

          {sendError && <p role="alert" className="mb-4 text-sm font-medium text-coral">{sendError}</p>}
          {retiredAndSent && !activeSend && (
            <p className="mb-4 rounded-lg bg-ink/5 p-3 text-sm text-ink/70">
              This blast is retired, so it can&apos;t be sent again. Press &ldquo;Use again&rdquo; at the top to send it.
            </p>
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
                  <div className="flex justify-center gap-2">
                    {activeSend.status === 'SENDING' && <Button variant="ghost" onClick={handlePause}>Pause</Button>}
                    {activeSend.status === 'PAUSED' && <Button onClick={handleResume}>Resume</Button>}
                    <Button variant="danger" onClick={() => setConfirmingCancel(true)}>Cancel</Button>
                  </div>
                </BlastSendProgress>
              ) : (
                // Greyed out once the send has finished, so it's clear the blast
                // has just gone and it isn't sent twice by mistake. Reopening
                // the blast starts afresh, ready to send again.
                <Button onClick={handleSendBlastNowClick} disabled={previewing || !!justSent || retiredAndSent} loading={previewing} className="w-full">Send Blast Now</Button>
              )}
            </>
          )}
        </Card>
      )}

      {tab === 'clicks' && (
        <div className="space-y-4">
          {clicksFailed ? <p role="alert" className="text-sm text-coral">The clicks couldn&apos;t be loaded. Please try again.</p> : !clicks ? <Loader label="Loading clicks…" /> : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-plum/10 p-4"><div className="text-2xl font-extrabold text-plum">{clicks.members.toLocaleString('en-AU')}</div><div className="text-xs font-bold uppercase text-ink/50">Members who clicked</div></div>
                <div className="rounded-xl bg-plum/10 p-4"><div className="text-2xl font-extrabold text-plum">{clicks.clicks.toLocaleString('en-AU')}</div><div className="text-xs font-bold uppercase text-ink/50">Clicks in all</div></div>
              </div>
              <p className="text-xs text-ink/50">
                Clicks on this blast&apos;s links to pages on fastmatch.com.au, in emails sent from 1 December 2026. Unsubscribe and &ldquo;Update your details&rdquo; aren&apos;t counted,
                nor are links to other websites. A few clicks may be a company&apos;s email security checking a link before the person sees it.
              </p>
              <Card>
                <h2 className="mb-3 font-extrabold text-ink">Links</h2>
                {clicks.links.length === 0 && <p className="text-sm text-ink/40">No tracked links yet: they&apos;re set up when the blast is next sent.</p>}
                <div className="space-y-2">
                  {clicks.links.map((l) => (
                    <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-cream/40 p-3 text-sm">
                      <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-bold text-ink hover:text-plum hover:underline">{l.label}</a>
                      <span className="text-ink/60">{countOf(l.members, 'member', 'members')} · {countOf(l.clicks, 'click', 'clicks')}</span>
                    </div>
                  ))}
                </div>
              </Card>
              <Card>
                <h2 className="mb-3 font-extrabold text-ink">Who clicked</h2>
                {clicks.people.length === 0 && <p className="text-sm text-ink/40">Nobody yet.</p>}
                <div className="space-y-2">
                  {clicks.people.map((p) => (
                    <div key={`${p.memberId}-${p.link}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-cream/40 p-3">
                      <div>
                        <a href={`/admin/members/${p.memberId}`} className="text-sm font-bold text-ink hover:text-plum hover:underline">{p.name}</a>
                        <div className="text-xs text-ink/50">{p.email} · {p.link}</div>
                      </div>
                      <div className="text-right text-xs text-ink/60">
                        <div><b className="text-ink">{p.clicks === 1 ? 'Clicked once' : `Clicked ${p.clicks} times`}</b></div>
                        <div>Last {activityTime(p.lastClickedAt, EVENT_TIME_ZONE)}{p.clicks > 1 && <> · first {activityTime(p.firstClickedAt, EVENT_TIME_ZONE)}</>}</div>
                      </div>
                    </div>
                  ))}
                </div>
                {clicks.more > 0 && <p className="mt-2 text-xs text-ink/50">And {clicks.more.toLocaleString('en-AU')} more, clicked earlier.</p>}
              </Card>
            </>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-2">
          {historyError && <p role="alert" className="text-sm font-medium text-coral">{historyError}</p>}
          {sends.map((s) => {
            const missed = missedCount(s);
            // Offered once per send, and not while another send is going.
            const canResend = missed > 0 && !sends.some((x) => x.retryOfId === s.id) && s.status !== 'SENDING' && s.status !== 'PAUSED' && !activeSend;
            return (
              <div key={s.id} className="rounded-lg border border-ink/10 bg-white p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-ink">{new Date(s.startedAt).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</div>
                    {s.retryOfId && <div className="text-xs text-ink/60">Email to those who missed out on an earlier send</div>}
                    {/* Failures used to be counted as sent. */}
                    <div className={`text-xs ${s.failedCount ? 'font-bold text-coral' : 'text-ink/50'}`}>
                      {s.failedCount ? blastOutcome(s.sentCount - s.failedCount, s.failedCount) : `${s.sentCount} / ${s.totalRecipients} sent`}
                    </div>
                  </div>
                  <Badge tone={s.status === 'SENT' ? 'green' : 'muted'}>{s.status}</Badge>
                </div>
                {/* Still going: its progress, updated every 2 seconds (refreshSends). */}
                {(s.status === 'SENDING' || s.status === 'PAUSED') && (
                  <div className="mt-2">
                    <ProgressBar value={s.sentCount} max={Math.max(s.totalRecipients, 1)} label="Blast sending progress" barClassName={s.status === 'PAUSED' ? 'bg-ink/30' : 'bg-plum'} />
                    <p className="mt-1 text-xs text-ink/50">
                      {s.status === 'PAUSED' ? 'Paused. ' : 'Sending now: this updates as it goes. '}
                      <button type="button" onClick={() => setTab('send')} className="font-bold text-plum underline">{s.status === 'PAUSED' ? 'Resume or cancel it on the Send tab' : 'Pause or cancel it on the Send tab'}</button>
                    </p>
                  </div>
                )}
                {canResend && (
                  <Button variant="ghost" onClick={() => { setHistoryError(null); setConfirmingMissed(s); }} className="mt-2 w-full">
                    Send to the {countOf(missed, 'member', 'members')} who missed out
                  </Button>
                )}
              </div>
            );
          })}
          {sends.length === 0 && <p className="text-sm text-ink/50">No sends yet.</p>}
        </div>
      )}

      {/* Final confirmation — the "preview final time" step. Shows the same
          rendered email plus the exact locked-in count, and requires an
          explicit second click before anything actually sends. */}
      {confirmingSend && (
        <Modal title="Confirm and send" onClose={() => setConfirmingSend(false)} wide>
            <p className="mb-3 text-sm text-ink/60">
              This will send to <b>{countOf(previewCount ?? 0, 'member', 'members')}</b> right now. This is the last chance to check before it goes out.
            </p>
            {campaign.sendEmail && renderedHtml && <EmailPreview html={renderedHtml} className="mb-4 h-72 w-full rounded-lg border border-ink/10" title="Final preview" />}
            {campaign.sendSms && (
              <div className="mb-4">
                <div className="mb-1 text-xs font-bold uppercase tracking-wide text-ink/50">Text message</div>
                <div className="whitespace-pre-wrap rounded-lg border border-ink/10 bg-cream/40 p-3 text-sm text-ink">{withOptOut(campaign.smsBody ?? '')}</div>
                <SmsCounter body={campaign.smsBody ?? ''} className="mt-1" />
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setConfirmingSend(false)} className="flex-1">Cancel</Button>
              <Button onClick={handleConfirmSend} className="flex-1">Confirm &amp; Send Now</Button>
            </div>
        </Modal>
      )}
      {confirmingMissed && (
        <Modal title="Send to those who missed out?" onClose={() => setConfirmingMissed(null)} busy={sendingMissed}>
          <p className="mb-4 text-sm text-ink/70">
            This sends the blast&apos;s email, as it is now, to the {countOf(missedCount(confirmingMissed), 'member', 'members')} it
            didn&apos;t reach on {new Date(confirmingMissed.startedAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })} because
            the mail server was busy. No text message goes. Anyone who has unsubscribed or bounced since is left out.
          </p>
          {historyError && <p role="alert" className="mb-3 text-sm font-medium text-coral">{historyError}</p>}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setConfirmingMissed(null)} disabled={sendingMissed} className="flex-1">Cancel</Button>
            <Button onClick={handleSendMissed} disabled={sendingMissed} loading={sendingMissed} className="flex-1">Send now</Button>
          </div>
        </Modal>
      )}
      {confirmingCancel && (
        <Modal title="Cancel this send?" onClose={() => setConfirmingCancel(false)} busy={cancelling}>
          <p className="mb-4 text-sm text-ink/70">The members not reached yet won&apos;t get it, and a cancelled send can&apos;t be resumed.</p>
          <div className="flex gap-2">
            <Button variant="danger" onClick={handleCancel} disabled={cancelling} loading={cancelling} className="flex-1">Yes, cancel the send</Button>
            <Button variant="ghost" onClick={() => setConfirmingCancel(false)} disabled={cancelling} className="flex-1">Keep sending</Button>
          </div>
        </Modal>
      )}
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-ink/5 py-2.5 text-sm last:border-0">
      <span className="text-ink/50">{label}</span><span className="font-bold text-ink">{value}</span>
    </div>
  );
}
