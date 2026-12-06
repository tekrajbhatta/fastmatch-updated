import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { buildMemberWhere } from '@/lib/memberFilter';
import { recipientFilter } from '@/lib/campaigns/audience';
import { blastFilterSchema } from '@/lib/campaigns/fields';
import { boxesFromSavedFilter, filterWithBoxes } from '@/lib/campaigns/sendTabFilter';

/**
 * "Leave out members this blast has already been sent to" (Dec 2026): Gil
 * sent his "We're back!!" blast to Sydney age band by age band, and now wants
 * the rest of Sydney without repeating it to anyone it already reached.
 */

const h = vi.hoisted(() => ({ admin: null as any, campaign: null as any, wheres: [] as string[] }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    campaign: { findUniqueOrThrow: vi.fn(async () => h.campaign) },
    member: {
      // 25 match, 10 of them not sent it yet; 3 more each way if held back members count.
      count: vi.fn(async ({ where }: any) => {
        const w = JSON.stringify(where);
        h.wheres.push(w);
        return (w.includes('"blastsReceived"') ? 10 : 25) + (w.includes('"emailHeldBack":false') ? 0 : 3);
      }),
      findMany: vi.fn(async () => []),
    },
  },
}));
vi.mock('@/lib/auth', async (orig) => ({ ...(await orig<typeof import('@/lib/auth')>()), requireAdmin: vi.fn(async () => h.admin) }));
vi.mock('@/lib/memberSearch', () => ({ withMobileMatches: vi.fn(async (f: unknown) => f) }));

const BLAST = { id: 'c1', sendEmail: true, sendSms: false, ignorePreference: false };

beforeEach(() => { h.admin = { id: 'gil', isAdmin: true }; h.campaign = { ...BLAST, filter: {} }; h.wheres = []; });

describe('leaving out members a blast has already been sent to', () => {
  it('means: no record of this blast reaching them', () => {
    expect(buildMemberWhere({ notSentBlastId: 'c1' })).toMatchObject({ blastsReceived: { none: { campaignId: 'c1' } } });
    expect(buildMemberWhere({})).not.toHaveProperty('blastsReceived');
  });

  it('is the blast\'s own: the tick box becomes its id, and a filter can\'t name another blast', () => {
    const f = recipientFilter({ cityId: 'syd', leaveOutSent: true }, BLAST);
    expect(f.notSentBlastId).toBe('c1');
    expect(f).not.toHaveProperty('leaveOutSent');
    expect(buildMemberWhere(f).blastsReceived).toEqual({ none: { campaignId: 'c1' } });
    expect(recipientFilter({ cityId: 'syd' }, BLAST)).not.toHaveProperty('notSentBlastId');
    expect(recipientFilter({ notSentBlastId: 'other' }, BLAST)).not.toHaveProperty('notSentBlastId');
    // No blast id (the Members list's "blast these filtered members" page): nothing left out.
    expect(recipientFilter({ leaveOutSent: true }, { sendEmail: true, sendSms: false, ignorePreference: false })).not.toHaveProperty('notSentBlastId');
  });

  it('is kept with the blast\'s filter (only as a tick), and stays ticked on the Send tab', () => {
    expect(blastFilterSchema.parse({ cityId: 'syd', leaveOutSent: true })).toEqual({ cityId: 'syd', leaveOutSent: true });
    expect(blastFilterSchema.parse({ notSentBlastId: 'c9' })).toEqual({});
    expect(blastFilterSchema.safeParse({ leaveOutSent: 'yes' }).success).toBe(false);
    const saved = { cityId: 'syd', leaveOutSent: true };
    expect(boxesFromSavedFilter(saved).leaveOutSent).toBe(true);
    expect(filterWithBoxes(saved, boxesFromSavedFilter(saved))).toEqual(saved);
    expect(filterWithBoxes(saved, { ...boxesFromSavedFilter(saved), leaveOutSent: false })).toEqual({ cityId: 'syd' });
  });

  it('the Send tab\'s count leaves them out and says how many', async () => {
    const { POST } = await import('@/app/api/admin/campaigns/[id]/preview/route');
    const ask = (filter: unknown) => POST(
      new NextRequest('https://fastmatch.com.au/api/admin/campaigns/c1/preview', { method: 'POST', body: JSON.stringify({ filter }) }),
      { params: Promise.resolve({ id: 'c1' }) },
    ).then((r) => r.json());

    expect(await ask({ cityId: 'syd', leaveOutSent: true })).toMatchObject({ count: 10, alreadySent: 15, heldBack: 3 });
    expect(await ask({ cityId: 'syd' })).toMatchObject({ count: 25, alreadySent: 0, heldBack: 3 });
    // Ticked, the counts are all of members it hasn't reached yet.
    expect(await ask({ cityId: 'syd', leaveOutSent: true, includeHeldBack: true })).toMatchObject({ count: 13, alreadySent: 15, heldBack: 0 });
  });
});
