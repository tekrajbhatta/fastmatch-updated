import { describe, expect, it } from 'vitest';
import { ADS_TO_DELETE, AD_TO_FIX, NEW_WORDS, adPlan, adText, isPutRight } from '../oldAds';

const old = { badge: "<!--rich--><div>Australia's original speed dating pioneers are back!!</div>", code: '<!--rich--><div>FMFEBFREE</div>' };
const as = (a: { id: string; name: string; saved: string }, design: unknown = old) => ({ id: a.id, name: a.name, updatedAt: new Date(a.saved), design });
const all = () => [as(AD_TO_FIX), ...ADS_TO_DELETE.map((a) => as(a))];

describe('putting the saved ads right', () => {
  it('changes one ad, deletes five and leaves any other alone', () => {
    const plan = adPlan([...all(), { id: 'new', name: 'A new ad', updatedAt: new Date(), design: old }]);
    expect(plan.fix?.id).toBe(AD_TO_FIX.id);
    expect(plan.remove.map((a) => a.id)).toEqual(ADS_TO_DELETE.map((a) => a.id));
    expect(plan.stop).toEqual([]);
  });

  it('stops at an ad saved since', () => {
    const ads = all();
    ads[2].updatedAt = new Date('2026-12-30T00:00:00.000Z');
    expect(adPlan(ads).stop).toHaveLength(1);
    ads[0].updatedAt = new Date('2026-12-30T00:00:00.000Z');
    expect(adPlan(ads).stop).toHaveLength(2);
    expect(adPlan([]).stop).toHaveLength(1);
  });

  it('has nothing to do the second time, or after the ad was put right by hand', () => {
    const plan = adPlan([{ ...as(AD_TO_FIX, { ...old, ...NEW_WORDS }), updatedAt: new Date() }]);
    expect(plan).toEqual({ fix: null, done: true, remove: [], stop: [] });
    expect(isPutRight(old)).toBe(false);
  });

  it('writes the new words as plain text for the preview', () => {
    expect(adText(NEW_WORDS.offerText)).toBe('Register and reserve your FREE place now');
  });
});
