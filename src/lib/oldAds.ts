import type { AdDesign } from './socialAd';

/**
 * Gil's six saved ads of December 2026, for src/scripts/fixAds.ts. All six
 * give the code FMFEBFREE, which has ended, and call FastMatch "Australia's
 * original speed dating pioneers". One is about the three free events and
 * stays, with new words. The other five are for events that are hidden, a
 * draft, on another date or $49 now.
 *
 * `saved`: when each was last saved. One saved since then is left alone.
 */
export const AD_TO_FIX = { id: 'cmy2m83b30009bafyv34py3ve', name: 'FREE speed dating events', saved: '2026-12-28T06:44:09.173Z' };

export const ADS_TO_DELETE: { id: string; name: string; saved: string; why: string }[] = [
  { id: 'cmy2lma750001bafyn0spq7cn', name: 'Valentines Day Speed Dating Glebe, 45 to 60 years', saved: '2026-12-25T07:10:11.134Z', why: 'its event is a draft' },
  { id: 'cmy2m4goz0005bafyp1led94y', name: 'Valentines Day Speed Dating Surry Hills, 25 to 45 years', saved: '2026-12-25T07:09:51.302Z', why: 'its event is hidden' },
  { id: 'cmy2m20mv0003bafyvpun5e4q', name: 'Valentines Day Speed Dating Surry Hills, 30 to 45 years', saved: '2026-12-25T07:09:35.531Z', why: 'it says 10 February, the event is on 3 February' },
  { id: 'cmy2m5rse0007bafymyvsuhl7', name: 'Valentines Day Speed Dating Glebe, 40 to 55 years', saved: '2026-12-25T07:09:18.659Z', why: 'its event is hidden' },
  { id: 'cmy2mc1d2000bbafy175mmegd', name: 'Speed Dating Glebe, 30 to 55 years', saved: '2026-12-25T07:09:03.731Z', why: 'it says free, the event is $49' },
];

/** The new words, in the Ad Maker's own format. The offer keeps its yellow. */
export const NEW_WORDS: Pick<AdDesign, 'badge' | 'offerText' | 'code'> = {
  badge: 'Established 1999',
  offerText: '<!--rich--><div><span style="color:rgb(255, 212, 59)">Register and reserve your FREE place now</span></div>',
  code: '',
};

/** An ad's line as plain words, for the preview. */
export const adText = (value: string) => value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** Neither the code nor the old claim is left in an ad: it has been put right, by the script or by hand. */
export const isPutRight = (design: unknown) => !/FMFEBFREE|original speed dating pioneers/i.test(JSON.stringify(design));

type SavedAd = { id: string; name: string; updatedAt: Date; design: unknown };

/** What there is to do, and why to stop: an ad that isn't as it was when the list above was made. */
export function adPlan(ads: SavedAd[]) {
  const byId = new Map(ads.map((a) => [a.id, a]));
  const stop: string[] = [];
  const asItWas = (known: { id: string; name: string; saved: string }) => {
    const ad = byId.get(known.id)!;
    const same = ad.name === known.name && ad.updatedAt.toISOString() === known.saved;
    if (!same) stop.push(`"${ad.name}" was changed after ${known.saved.slice(0, 10)}`);
    return same;
  };
  const kept = byId.get(AD_TO_FIX.id);
  if (!kept) stop.push(`"${AD_TO_FIX.name}" isn't there`);
  const done = !!kept && isPutRight(kept.design);
  const fix = kept && !done && asItWas(AD_TO_FIX) ? kept : null;
  const remove = ADS_TO_DELETE.filter((a) => byId.has(a.id) && asItWas(a));
  return { fix, done, remove, stop };
}
