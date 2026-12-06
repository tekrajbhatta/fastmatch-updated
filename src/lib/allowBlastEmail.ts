/**
 * Gil's decision (6 Dec 2026): the old site's terms let FastMatch email its
 * members about events and offers, so blasts may also email members whose
 * contact method says otherwise. "Do not contact" becomes "Email" (it looks
 * like a one-off old-site setting: nearly all joined in 2006-07 and were last
 * contacted in 2007) and "SMS only" becomes "Email and SMS" (texts kept).
 * Run once by src/scripts/allowBlastEmail.ts.
 *
 * Event news and offers are never turned back on: an unsubscribe withdraws
 * consent under the Spam Act whatever the sign-up terms said, so members
 * with offers off are left exactly as they are. So are accounts that never
 * signed up (a friend booked them in) and staff (franchisee) logins.
 */

export const ALLOW_EMAIL_GROUPS = {
  'do-not-contact': { from: 'DO_NOT_CONTACT', to: 'EMAIL', label: '"Do not contact" → "Email"' },
  'sms-only': { from: 'SMS', to: 'EMAIL_AND_SMS', label: '"SMS only" → "Email and SMS"' },
} as const;

export type AllowEmailGroup = keyof typeof ALLOW_EMAIL_GROUPS;

/**
 * The groups to change, from the command line: both, or just one with
 * --only=do-not-contact or --only=sms-only. Null for anything else.
 */
export function allowEmailGroups(args: string[]): AllowEmailGroup[] | null {
  const only = args.filter((a) => a.startsWith('--only'));
  if (only.length === 0) return ['do-not-contact', 'sms-only'];
  if (only.length > 1) return null;
  const m = /^--only=(.+)$/.exec(only[0]);
  return m && m[1] in ALLOW_EMAIL_GROUPS ? [m[1] as AllowEmailGroup] : null;
}

/** Which members a group changes: offers on, signed up, not staff. */
export function allowEmailWhere(group: AllowEmailGroup) {
  return {
    contactMethod: ALLOW_EMAIL_GROUPS[group].from,
    marketingOptIn: true,
    awaitingPasswordSetup: false,
    isFranchisee: false,
  } as const;
}
