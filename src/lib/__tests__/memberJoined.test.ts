import { describe, it, expect } from 'vitest';
import { buildMemberWhere } from '@/lib/memberFilter';
import { memberFilterFromParams, memberFilterToParams, describeMemberFilter, joinedDayParam } from '@/lib/memberFilterParams';
import { blastFilterSchema } from '@/lib/campaigns/fields';
import { boxesFromSavedFilter, filterWithBoxes } from '@/lib/campaigns/sendTabFilter';
import { recipientFilter } from '@/lib/campaigns/audience';

/**
 * "Joined from / Joined to" (Gil, Dec 2026): members who registered between
 * two days, on the Members list and a blast's Send tab, so he can email
 * everyone who signed up after his ads started.
 */

describe('Joined from / to', () => {
  it('are whole days on Sydney\'s clock: from 12:00 am on the first to the end of the last', () => {
    // December is daylight time in Sydney (UTC+11), July isn't (UTC+10).
    expect(buildMemberWhere({ joinedFrom: '2026-12-01', joinedTo: '2027-01-31' }).createdAt).toEqual({
      gte: new Date('2026-11-30T13:00:00.000Z'),
      lt: new Date('2027-01-31T13:00:00.000Z'),
    });
    expect(buildMemberWhere({ joinedFrom: '2026-07-01' }).createdAt).toEqual({ gte: new Date('2026-06-30T14:00:00.000Z') });
    expect(buildMemberWhere({ joinedTo: '2026-07-01' }).createdAt).toEqual({ lt: new Date('2026-07-01T14:00:00.000Z') });
    expect(buildMemberWhere({})).not.toHaveProperty('createdAt');
  });

  it('typed the wrong way round still means the same days, and a bad day is ignored', () => {
    expect(buildMemberWhere({ joinedFrom: '2027-01-31', joinedTo: '2026-12-01' }).createdAt).toEqual(
      buildMemberWhere({ joinedFrom: '2026-12-01', joinedTo: '2027-01-31' }).createdAt,
    );
    for (const bad of ['2026-02-30', '2026-13-01', '1/12/2026', 'yesterday', '', '2026-12-1']) expect(joinedDayParam(bad), bad).toBeUndefined();
    expect(buildMemberWhere({ joinedFrom: 'nonsense' })).not.toHaveProperty('createdAt');
  });

  it('travel in the address with the rest of the filter, and say so in "Filter currently applied"', () => {
    const f = memberFilterFromParams(new URLSearchParams('cityId=syd&joinedFrom=2026-12-08&joinedTo=2027-01-15&page=3'));
    expect(f).toMatchObject({ cityId: 'syd', joinedFrom: '2026-12-08', joinedTo: '2027-01-15' });
    expect(memberFilterToParams(f).toString()).toBe('cityId=syd&joinedFrom=2026-12-08&joinedTo=2027-01-15');
    expect(memberFilterFromParams(new URLSearchParams('joinedFrom=2026-31-12')).joinedFrom).toBeUndefined();
    expect(describeMemberFilter({ joinedFrom: '2026-12-08', joinedTo: '2027-01-15' })).toEqual(['Joined 8 Dec 2026 to 15 Jan 2027']);
    expect(describeMemberFilter({ joinedFrom: '2026-12-08' })).toEqual(['Joined from 8 Dec 2026']);
    expect(describeMemberFilter({ joinedTo: '2027-01-15' })).toEqual(['Joined up to 15 Jan 2027']);
    expect(describeMemberFilter({ joinedFrom: '2026-12-08', joinedTo: '2026-12-08' })).toEqual(['Joined on 8 Dec 2026']);
  });

  it('are kept by a blast made from the Members list, so it doesn\'t go to every member', () => {
    expect(blastFilterSchema.parse({ cityId: 'syd', joinedFrom: '2026-12-08', joinedTo: '' })).toEqual({ cityId: 'syd', joinedFrom: '2026-12-08' });
    expect(blastFilterSchema.safeParse({ joinedFrom: '8/12/2026' }).success).toBe(false);
    const parsed = blastFilterSchema.parse({ joinedFrom: '2026-12-08' });
    const where = buildMemberWhere(recipientFilter(parsed, { sendEmail: true, sendSms: false, ignorePreference: false }));
    expect(where.createdAt).toEqual({ gte: new Date('2026-12-07T13:00:00.000Z') });
    expect(where.marketingOptIn).toBe(true);
  });

  it('are boxes on the Send tab: opened from the saved filter and saved back', () => {
    const saved = { cityId: 'syd', joinedFrom: '2026-12-08', search: 'gil' };
    const boxes = boxesFromSavedFilter(saved);
    expect(boxes).toMatchObject({ joinedFrom: '2026-12-08', joinedTo: '' });
    expect(filterWithBoxes(saved, boxes)).toEqual(saved);
    expect(filterWithBoxes(saved, { ...boxes, joinedFrom: '', joinedTo: '2027-01-15' })).toEqual({ cityId: 'syd', joinedTo: '2027-01-15', search: 'gil' });
    expect(boxesFromSavedFilter({ joinedFrom: 'junk' }).joinedFrom).toBe('');
  });
});
