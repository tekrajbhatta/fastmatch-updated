import { describe, expect, it } from 'vitest';
import { adDesignSchema, updatedDesign, type AdDesign } from '../socialAd';
import { adText, blastPutRight, relaunchAd, freeEventsAdRight, type RelaunchEvent } from '../relaunchWords';

const event = (over: Partial<RelaunchEvent> = {}): RelaunchEvent => ({
  name: '30 to 45 years', startsAt: '2027-02-03T08:00:00.000Z', ageMin: 30, ageMax: 45, maxMen: 12, maxWomen: 12, ratingAudience: 'OPPOSITE_GENDER', cost: '0',
  theme: { name: 'Free speed dating' }, venue: { name: 'The Nocturne', address: '557 Crown St, Surry Hills' }, city: { name: 'Sydney' }, ...over,
});

describe('the relaunch ads', () => {
  it('say free only when the event is', () => {
    const free = relaunchAd(event());
    expect(free.name).toBe('Speed Dating Surry Hills, 30 to 45 years');
    expect(adText(free.design.head)).toBe('FastMatch Speed Dating FREE RELAUNCH EVENT');
    expect(adText(free.design.venue)).toBe('Ages 30–45 years - The Nocturne, Surry Hills / Wed 3 Feb, 7:00pm');
    const paid = relaunchAd(event({ cost: '49', theme: { name: "Free Valentine's Day Speed Dating" }, maxMen: 15 }));
    expect(adText(paid.design.head)).toBe("Valentine's Day Speed Dating RELAUNCH EVENT");
    expect(JSON.stringify(paid.design).replace(/"auto":.*/, '')).not.toMatch(/free/i);
    expect(adText(paid.design.sub)).toContain('up to 15 singles');
  });

  it('can be opened and saved in the Ad Maker, which finds nothing to update', () => {
    const { design } = relaunchAd(event());
    expect(adDesignSchema.parse(design)).toEqual(design);
    expect(updatedDesign(design, event())).toBeNull();
    expect(JSON.stringify(design)).not.toMatch(/FMFEBFREE|original|pioneer|Fastmatch/);
  });

  it('spell FastMatch right, without blank lines, and keep the rest', () => {
    const ad = (sub: string) => ({ sub }) as AdDesign;
    const right = freeEventsAdRight(ad('<!--rich--><div>the Fastmatch way!</div><div><br></div><div><span style="x">Wed Jan 27th</span></div><div> </div><div>Chat</div>'))!;
    expect(right.sub).toBe('<!--rich--><div>the FastMatch way!</div><div><span style="x">Wed Jan 27th</span></div><div>Chat</div>');
    expect(freeEventsAdRight(right)).toBeNull();
  });
});

describe('the "We\'re back!!" blasts', () => {
  const heading = `<!--rich--><a href="https://www.google.com" style="color:red">BY POPULARt DEMAND!!</a><br />AUSTRALIA'S ORIGINAL SPEED DATING <br />PIONEERS, ARE BACK TO RUN SPEED DATING`;
  const freeText = '<p>our limited <span>FREE events offer (Use code FMDCFREE)</span></p>';

  it('lose the claim, the link and the code, and keep the rest', () => {
    const right = blastPutRight({ heading, freeText })!;
    expect(right.words.heading).toBe('<!--rich--><span style="color:red">BY POPULAR DEMAND!!</span><br />FASTMATCH IS BACK TO RUN SPEED DATING');
    expect(right.words.freeText).toBe('<p>our limited <span>FREE events offer</span></p>');
    expect(right.changes).toHaveLength(4);
    expect(right.left).toBe(false);
    expect(blastPutRight(right.words)).toBeNull();
  });

  it('say so when the claim is there in other words', () => {
    expect(blastPutRight({ heading: 'The pioneers are back', freeText })?.left).toBe(true);
  });
});
