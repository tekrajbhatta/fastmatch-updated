import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AGE_PAGES } from '@/lib/agePages';
import { bookingPixelEvent, pixelAllowedOn, validPixelId } from '@/lib/metaPixel';
import { claimPixelPurchase } from '@/lib/pixelPurchase';

/** The Meta Pixel (Dec 2026): where it runs, and the booked page's Purchase, once per booking. */

const h = vi.hoisted(() => ({ booking: null as any, friendsPaid: null as number | null, claims: 0 }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    booking: {
      findUnique: vi.fn(async () => h.booking),
      updateMany: vi.fn(async ({ where }: any) => {
        if (!h.booking || h.booking.pixelPurchaseAt !== null || where.pixelPurchaseAt !== null) return { count: 0 };
        h.booking.pixelPurchaseAt = new Date(); h.claims++;
        return { count: 1 };
      }),
      aggregate: vi.fn(async () => ({ _sum: { paidAmount: h.friendsPaid } })),
    },
  },
}));

const NOW = new Date('2027-01-10T09:00:00Z');
beforeEach(() => {
  h.claims = 0; h.friendsPaid = null;
  h.booking = { id: 'b1', status: 'CONFIRMED', paymentMethod: null, bookedById: null, confirmedAt: new Date('2027-01-10T08:59:00Z'), pixelPurchaseAt: null, paidAmount: '49.00' };
});

describe('where the pixel runs', () => {
  it('the public pages, events and the booked page', () => {
    for (const p of ['/', '/events', '/events/', '/events/speed-dating-35-to-50-sydney-34', '/events/cmw7f9kit0001ggaoae4d69me/booked', '/how-speed-dating-works', ...AGE_PAGES.map((x) => x.path), '/about', '/contact', '/privacy', '/terms', '/login', '/register']) expect(pixelAllowedOn(p), p).toBe(true);
  });
  it('never the admin, members\' own pages, check-in or pages reached from emailed links', () => {
    for (const p of ['/admin', '/admin/members/m1', '/account', '/account/unsubscribe', '/matches', '/feedback', '/tell-a-friend', '/verify-mobile', '/events/e1/checkin',
      '/reset-password', '/set-password', '/verify-email', '/complete-signup', '/unsubscribe', '/optout', '/forgot-password']) expect(pixelAllowedOn(p), p).toBe(false);
  });
  it('only with an id made of digits', () => {
    expect(validPixelId(' 4132664357037457 ')).toBe('4132664357037457');
    for (const bad of [undefined, null, '', 'abc', '123', "1');alert(1)//"]) expect(validPixelId(bad)).toBeNull();
  });
});

describe('the booked page\'s Purchase', () => {
  it('is what was paid, with the booking as its id, and only once', async () => {
    expect(await claimPixelPurchase('e1', 'm1', NOW)).toEqual({ bookingId: 'b1', value: 49 });
    expect(await claimPixelPurchase('e1', 'm1', NOW)).toBeNull();
    expect(h.claims).toBe(1);
  });
  it('counts the friends booked in, not those refunded', async () => {
    h.booking.paidAmount = '44.10'; h.friendsPaid = 88.2;
    expect(await claimPixelPurchase('e1', 'm1', NOW)).toEqual({ bookingId: 'b1', value: 132.3 });
  });
  it('is claimed once for a free booking too, with nothing paid', async () => {
    h.booking.paidAmount = '0.00';
    expect(await claimPixelPurchase('e1', 'm1', NOW)).toEqual({ bookingId: 'b1', value: 0 });
    expect(await claimPixelPurchase('e1', 'm1', NOW)).toBeNull();
  });

  it('is a Purchase only when something was paid; a free booking is CompleteRegistration, with no value', () => {
    expect(bookingPixelEvent({ bookingId: 'b1', value: 88.2 })).toEqual(['Purchase', { value: 88.2, currency: 'AUD' }, { eventID: 'b1' }]);
    expect(bookingPixelEvent({ bookingId: 'b1', value: 0.01 })[0]).toBe('Purchase');
    expect(bookingPixelEvent({ bookingId: 'b2', value: 0 })).toEqual(['CompleteRegistration', {}, { eventID: 'b2' }]);
  });
  it('isn\'t sent for an unpaid booking, one Gil recorded, a friend\'s, or one more than a day old', async () => {
    const cases = [{ status: 'PENDING' }, { status: 'REFUNDED' }, { paymentMethod: 'PAY_AT_DOOR' }, { paymentMethod: 'CASH' }, { paymentMethod: 'FRIEND_BOOKED_IN' },
      { bookedById: 'lead' }, { confirmedAt: null }, { confirmedAt: new Date('2027-01-09T08:00:00Z') }];
    for (const c of cases) {
      h.booking = { ...h.booking, pixelPurchaseAt: null, status: 'CONFIRMED', paymentMethod: null, bookedById: null, confirmedAt: new Date('2027-01-10T08:59:00Z'), ...c };
      expect(await claimPixelPurchase('e1', 'm1', NOW), JSON.stringify(c)).toBeNull();
    }
    h.booking = null;
    expect(await claimPixelPurchase('e1', 'm1', NOW)).toBeNull();
    expect(h.claims).toBe(0);
  });
});
