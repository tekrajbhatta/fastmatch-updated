import { Icon } from '@/components/Icon';
import { Badge } from '@/components/ui';
import { Notice } from '@/components/site/form';
import SmsCounter from '@/components/SmsCounter';
import { withOptOut } from '@/lib/sms/optOut';

/*
 * How the admin shows a blast: what it goes out as, and where it stands. For
 * the list, a blast's own page and its History.
 */

export interface BlastSummary { sendEmail: boolean; sendSms: boolean }

export const blastType = (b: BlastSummary) => (b.sendEmail && b.sendSms ? 'Email + SMS' : b.sendEmail ? 'Email' : 'SMS');

/** An envelope, or a speech bubble for one that's only texted. */
export function BlastIcon({ blast }: { blast: BlastSummary }) {
  return (
    <span aria-hidden="true" className="inline-flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full bg-lilac text-violet">
      <Icon name={blast.sendSms && !blast.sendEmail ? 'chat' : 'mail'} size={20} />
    </span>
  );
}

const STATUS = {
  UNUSED: { word: 'Unused', tone: 'muted' },
  PENDING: { word: 'Pending', tone: 'muted' },
  SENDING: { word: 'Sending', tone: 'plum' },
  PAUSED: { word: 'Paused', tone: 'amber' },
  SENT: { word: 'Sent', tone: 'green' },
  CANCELLED: { word: 'Cancelled', tone: 'red' },
} as const;

/** Where a blast stands, or one of its sends (CampaignSendStatus; "Unused" before the first). */
export function SendPill({ status }: { status: string }) {
  const { word, tone } = STATUS[status as keyof typeof STATUS] ?? STATUS.PENDING;
  return <Badge tone={tone}>{status === 'SENT' && <Icon name="check" size={16} strokeWidth={2.6} />}{word}</Badge>;
}

/** The status, and "Retired" for one that isn't re-used any more. */
export function BlastPills({ status, reusable }: { status: string; reusable: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <SendPill status={status} />
      {!reusable && <Badge tone="muted">Retired</Badge>}
    </span>
  );
}

/** A blast's text exactly as members get it, so its wording and cost can be checked before sending. */
export function TextMessage({ body }: { body: string }) {
  return (
    <div>
      <p className="whitespace-pre-wrap break-words rounded-tile border border-line bg-mist px-4 py-3.5 leading-[1.45] text-ink">
        {withOptOut(body) || <span className="text-ink-soft">No message yet. Add one with Edit Blast.</span>}
      </p>
      <SmsCounter body={body} className="mt-2" />
    </div>
  );
}

/** What's left with the SMS provider, once it has said so. */
export function SmsCredits({ credits }: { credits: number | null }) {
  if (credits === null) return null;
  return <Notice>SMS provider indicates <strong className="text-ink">{credits.toLocaleString()} credits</strong> remaining (not a dollar value).</Notice>;
}
