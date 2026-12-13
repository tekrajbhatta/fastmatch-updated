import { describe, it, expect } from 'vitest';
import { heldBackDeliveredWhere, HELD_BACK_PROVEN_SINCE } from '@/lib/clearHeldBack';

/**
 * clear-held-back-delivered (12 Dec 2026): "held back" is cleared only where
 * a blast email has proven the address.
 */
describe('held back, but since delivered', () => {
  it('is a held-back, not bounced member an email-only blast reached after the email check', () => {
    expect(heldBackDeliveredWhere()).toEqual({
      emailHeldBack: true,
      emailBounced: false,
      blastsReceived: { some: { firstSentAt: { gte: HELD_BACK_PROVEN_SINCE }, campaign: { sendEmail: true, sendSms: false } } },
    });
  });

  it('counts nothing from before the check ran (29 Nov 2026)', () => {
    expect(HELD_BACK_PROVEN_SINCE.toISOString()).toBe('2026-11-30T00:00:00.000Z');
  });
});
