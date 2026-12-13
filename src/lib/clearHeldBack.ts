/**
 * Members held back after the November email check (emailHeldBack: it
 * couldn't confirm the address) whose address has since been proven: a blast
 * email reached them and it didn't bounce. Their flag is out of date, so
 * blasts can include them without "Also send to addresses the email check
 * couldn't confirm". Used by src/scripts/clearHeldBackDelivered.ts.
 *
 * Only counted when the proof is an email: a blast that was email only (one
 * that also texts could have reached them by text alone), sent after the
 * email check ran on 29 Nov 2026 (three BigPond members "reached" on 28 Nov
 * were refused because of our missing MX record, not delivered).
 */
export const HELD_BACK_PROVEN_SINCE = new Date('2026-11-30T00:00:00Z');

export function heldBackDeliveredWhere() {
  return {
    emailHeldBack: true,
    emailBounced: false,
    blastsReceived: {
      some: {
        firstSentAt: { gte: HELD_BACK_PROVEN_SINCE },
        campaign: { sendEmail: true, sendSms: false },
      },
    },
  };
}
