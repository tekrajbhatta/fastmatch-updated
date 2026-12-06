import { prisma } from '../prisma';

/**
 * Who a blast reached (BlastRecipient, Dec 2026), written as each email or
 * text goes out (src/lib/campaigns/runSend.ts). The Send tab's "Leave out
 * members this blast has already been sent to" leaves these members out of a
 * later send of the same blast (recipientFilter, src/lib/campaigns/audience.ts).
 *
 * A member already recorded for the blast keeps their first time. It never
 * stops a send: the message has gone either way, so if the row can't be
 * written the send carries on and the problem is logged.
 */
export async function recordBlastRecipients(campaignId: string, memberIds: string[], sendId: string, at: Date = new Date()): Promise<void> {
  if (memberIds.length === 0) return;
  try {
    await prisma.blastRecipient.createMany({
      data: memberIds.map((memberId) => ({ campaignId, memberId, firstSentAt: at })),
      skipDuplicates: true,
    });
  } catch (err) {
    console.error(`Campaign send ${sendId}: couldn't record who it reached (${memberIds.length} member(s))`, err);
  }
}
