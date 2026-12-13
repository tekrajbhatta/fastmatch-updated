import { describeMemberFilter, joinedDayParam } from '../memberFilterParams';

/**
 * The boxes on a blast's Send tab, read from and written back to the blast's
 * saved filter (Campaign.filter). The tab used to open empty and replace the
 * saved filter wholesale on send, so a blast lost the audience it was last
 * sent to, and one set up from the Members list lost its search.
 *
 * No Prisma import: this runs in the browser too.
 */
export const CONTACT_METHODS = ['EMAIL_AND_SMS', 'EMAIL', 'SMS'] as const;
export type ContactMethod = (typeof CONTACT_METHODS)[number];
export const CONTACT_METHOD_LABELS: Record<ContactMethod, string> = {
  EMAIL_AND_SMS: 'Email and SMS',
  EMAIL: 'Email',
  SMS: 'SMS',
};

export interface SendTabBoxes {
  ageMin: string;
  ageMax: string;
  gender: '' | 'MALE' | 'FEMALE';
  cityId: string;
  /** None ticked: any contact method. */
  contactMethods: ContactMethod[];
  /**
   * "Also send to addresses the email check couldn't confirm" (members held
   * back after it, Member.emailHeldBack). Its tick box was taken off the tab
   * on 13 Dec 2026, as two-thirds of those tried bounced, so this is always
   * false now and saving drops it from the blast's filter. Sends already made
   * with it keep it in their own snapshot (runSend.ts).
   */
  includeHeldBack: boolean;
  /** Joined from / to: Sydney days, "YYYY-MM-DD", or empty for any. */
  joinedFrom: string;
  joinedTo: string;
  /**
   * "Leave out members this blast has already been sent to" (Dec 2026).
   * Saved with the blast, so it stays ticked for its later sends.
   */
  leaveOutSent: boolean;
}

// The saved-filter keys the Send tab shows. Anything else in the filter (the
// Members list's search) is kept as it is.
const SEND_TAB_KEYS = ['ageMin', 'ageMax', 'gender', 'cityId', 'contactMethods', 'includeHeldBack', 'joinedFrom', 'joinedTo', 'leaveOutSent'] as const;

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

const ageBox = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? String(v) : '');

export function boxesFromSavedFilter(saved: unknown): SendTabBoxes {
  const f = asRecord(saved);
  const methods = Array.isArray(f.contactMethods) ? f.contactMethods : [];
  return {
    ageMin: ageBox(f.ageMin),
    ageMax: ageBox(f.ageMax),
    gender: f.gender === 'MALE' || f.gender === 'FEMALE' ? f.gender : '',
    cityId: typeof f.cityId === 'string' ? f.cityId : '',
    contactMethods: CONTACT_METHODS.filter((m) => methods.includes(m)),
    // Never ticked to begin with (see SendTabBoxes).
    includeHeldBack: false,
    joinedFrom: joinedDayParam(f.joinedFrom) ?? '',
    joinedTo: joinedDayParam(f.joinedTo) ?? '',
    leaveOutSent: f.leaveOutSent === true,
  };
}

/**
 * The saved filter with the Send tab's boxes applied: each box sets its key
 * when filled in and removes it when cleared; everything else is kept.
 */
export function filterWithBoxes(saved: unknown, boxes: SendTabBoxes): Record<string, unknown> {
  const next: Record<string, unknown> = { ...asRecord(saved) };
  for (const key of SEND_TAB_KEYS) delete next[key];
  const age = (v: string) => (v.trim() === '' ? undefined : Number(v));
  const ageMin = age(boxes.ageMin);
  const ageMax = age(boxes.ageMax);
  if (ageMin !== undefined && Number.isFinite(ageMin)) next.ageMin = ageMin;
  if (ageMax !== undefined && Number.isFinite(ageMax)) next.ageMax = ageMax;
  if (boxes.gender) next.gender = boxes.gender;
  if (boxes.cityId) next.cityId = boxes.cityId;
  const methods = CONTACT_METHODS.filter((m) => boxes.contactMethods.includes(m));
  if (methods.length) next.contactMethods = methods;
  if (boxes.includeHeldBack) next.includeHeldBack = true;
  const joinedFrom = joinedDayParam(boxes.joinedFrom);
  const joinedTo = joinedDayParam(boxes.joinedTo);
  if (joinedFrom) next.joinedFrom = joinedFrom;
  if (joinedTo) next.joinedTo = joinedTo;
  if (boxes.leaveOutSent) next.leaveOutSent = true;
  return next;
}

/**
 * What else the saved filter limits the blast to that the Send tab has no box
 * for — the search carried over from the Members list — so the count isn't a
 * mystery. Each can be removed from the tab.
 */
export function otherSavedFilterParts(saved: unknown): { key: string; label: string }[] {
  const f = asRecord(saved);
  const search = typeof f.search === 'string' ? f.search.trim() : '';
  return [
    ...(search ? [{ key: 'search', label: describeMemberFilter({ search })[0] }] : []),
    ...(f.clickedBlast === true || f.clickedBlast === 'any'
      ? [{ key: 'clickedBlast', label: describeMemberFilter({ clickedBlast: 'any' })[0] }]
      : typeof f.clickedBlast === 'string' && f.clickedBlast
        ? [{ key: 'clickedBlast', label: describeMemberFilter({ clickedBlast: f.clickedBlast })[0] }]
        : []),
  ];
}
