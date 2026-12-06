import { describe, it, expect } from 'vitest';
import { ALLOW_EMAIL_GROUPS, allowEmailGroups, allowEmailWhere } from '@/lib/allowBlastEmail';
import { buildMemberWhere } from '@/lib/memberFilter';
import { recipientFilter } from '@/lib/campaigns/audience';

/**
 * Gil's decision (6 Dec 2026): blasts may email "Do not contact" and
 * "SMS only" members, but never anyone who turned event news and offers off.
 */
describe('allow-blast-email', () => {
  it('changes "Do not contact" to Email and "SMS only" to Email and SMS (texts kept)', () => {
    expect(ALLOW_EMAIL_GROUPS['do-not-contact']).toMatchObject({ from: 'DO_NOT_CONTACT', to: 'EMAIL' });
    expect(ALLOW_EMAIL_GROUPS['sms-only']).toMatchObject({ from: 'SMS', to: 'EMAIL_AND_SMS' });
  });

  it('does both groups, or one with --only, and refuses anything else', () => {
    expect(allowEmailGroups([])).toEqual(['do-not-contact', 'sms-only']);
    expect(allowEmailGroups(['--confirm'])).toEqual(['do-not-contact', 'sms-only']);
    expect(allowEmailGroups(['--only=sms-only', '--confirm'])).toEqual(['sms-only']);
    expect(allowEmailGroups(['--only=do-not-contact'])).toEqual(['do-not-contact']);
    for (const bad of [['--only=offers-off'], ['--only'], ['--only=sms-only', '--only=do-not-contact']]) expect(allowEmailGroups(bad), bad.join(' ')).toBeNull();
  });

  it('never touches members with offers off, accounts that never signed up, or staff', () => {
    for (const group of ['do-not-contact', 'sms-only'] as const) {
      expect(allowEmailWhere(group)).toEqual({
        contactMethod: ALLOW_EMAIL_GROUPS[group].from, marketingOptIn: true, awaitingPasswordSetup: false, isFranchisee: false,
      });
    }
  });

  it('once changed, an email blast picks them up (and still skips unsubscribed, bounced and held back members)', () => {
    const where = buildMemberWhere(recipientFilter({}, { sendEmail: true, sendSms: false, ignorePreference: false }));
    expect(where.marketingOptIn).toBe(true);
    const ways = (where.AND as { OR: Record<string, unknown>[] }[])[0].OR;
    expect(ways[0]).toMatchObject({ emailVerified: true, emailBounced: false, emailHeldBack: false, contactMethod: { in: ['EMAIL_AND_SMS', 'EMAIL'] } });
    expect((ways[0].contactMethod as { in: string[] }).in).toContain(ALLOW_EMAIL_GROUPS['do-not-contact'].to);
    expect((ways[0].contactMethod as { in: string[] }).in).toContain(ALLOW_EMAIL_GROUPS['sms-only'].to);
  });
});
