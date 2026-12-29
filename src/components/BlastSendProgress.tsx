import type { ReactNode } from 'react';
import { ProgressBar, Spinner } from '@/components/Spinner';

/**
 * Where a blast send has got to, shown on both screens that send blasts (a
 * blast's Send tab, and "blast these filtered members").
 *
 *   STARTING — the send request is out. Up to 100 recipients go inside that
 *              one request, so there's no count to show yet: a moving bar.
 *   SENDING  — a longer list is carrying on in batches of 100: a filling bar.
 *   PAUSED   — the same bar, stopped.
 *   SENT     — done.
 *
 * `children` are the controls for an in-progress send (Pause/Resume/Cancel)
 * or a link to the blast's history.
 *
 * `sentCount` is how far through the list the send has got; `failedCount` how
 * many of those a message didn't reach. Failures used to be counted as sent.
 */
export default function BlastSendProgress({
  status, sentCount, failedCount = 0, total, children,
}: {
  status: 'STARTING' | 'SENDING' | 'PAUSED' | 'SENT' | string;
  sentCount?: number;
  failedCount?: number;
  total: number;
  children?: ReactNode;
}) {
  const people = `${total.toLocaleString()} member${total === 1 ? '' : 's'}`;
  const failed = failedCount > 0 ? ` · ${failedCount.toLocaleString()} failed` : '';
  const box = 'mb-5 rounded-tile px-4 py-5 text-center leading-[1.45] text-ink-soft sm:px-6';
  const count = 'mb-1 text-[22px] font-extrabold leading-[1.25] tracking-[-0.012em]';

  if (status === 'SENT') {
    const delivered = Math.max(0, (sentCount ?? total) - failedCount);
    return (
      <div role="status" className={`${box} bg-lime-soft`}>
        <p className={`${count} text-moss`}>{failedCount > 0 ? blastOutcome(delivered, failedCount) : blastSoFar(sentCount ?? total, total)}</p>
        <p className="mb-4">
          {failedCount > 0
            ? 'Done. Some messages couldn’t be sent; everyone else has theirs. An email the mail server was too busy for can be sent again from History.'
            : 'Blast delivered to everyone in the filtered list.'}
        </p>
        <ProgressBar value={sentCount ?? total} max={Math.max(total, 1)} label="Blast sending progress" trackClassName="bg-white" barClassName="bg-moss" />
        {children && <div className="mt-4">{children}</div>}
      </div>
    );
  }

  const starting = status === 'STARTING';
  const paused = status === 'PAUSED';
  return (
    <div role="status" aria-live="polite" className={`${box} bg-lilac`}>
      <p className={`${count} flex items-center justify-center gap-2.5 text-plum`}>
        {!paused && <Spinner className="h-5 w-5 text-violet" />}
        <span>{starting ? `Sending to ${people}…` : `${(sentCount ?? 0).toLocaleString()} / ${total.toLocaleString()}${failed}`}</span>
      </p>
      <p className="mb-4">
        {starting
          ? 'Hold on, the blast is going out. Short lists finish in a few seconds; longer ones carry on in batches of 100.'
          : paused ? 'Paused' : 'Sending…'}
      </p>
      {starting ? (
        <ProgressBar label="Blast sending progress" trackClassName="bg-white" />
      ) : (
        <ProgressBar value={sentCount ?? 0} max={Math.max(total, 1)} label="Blast sending progress" trackClassName="bg-white" barClassName={paused ? 'bg-field' : 'bg-violet'} />
      )}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

/** The send was asked for, but the answer never came: "try again" could send it twice. */
export const MAY_BE_GOING = 'The connection dropped while the blast was starting, so it may be going out. Check its history before you send it again.';

/** "1,480 / 1,480 sent": how far a send got through its list. */
export function blastSoFar(sent: number, total: number): string {
  return `${sent.toLocaleString()} / ${total.toLocaleString()} sent`;
}

/** "1,234 sent", or "1,230 sent, 4 failed": for the progress box and a blast's History. */
export function blastOutcome(sent: number, failed: number): string {
  return failed > 0 ? `${sent.toLocaleString()} sent, ${failed.toLocaleString()} failed` : `${sent.toLocaleString()} sent`;
}
