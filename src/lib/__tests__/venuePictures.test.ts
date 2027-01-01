import { beforeEach, describe, it, expect, vi } from 'vitest';
import { venuePictures } from '@/lib/venuePictures';

/**
 * "Where we meet in Sydney" on the homepage shows each venue's picture from
 * admin. The names are typed in the page, and an admin may write them a little
 * differently.
 */

interface Row { name: string; imageUrl: string | null; logoUrl: string | null }
const h = vi.hoisted(() => ({ venues: [] as Row[], where: null as unknown }));
vi.mock('@/lib/prisma', () => ({ prisma: { venue: { findMany: async ({ where }: { where: unknown }) => { h.where = where; return h.venues; } } } }));

const venue = (name: string, imageUrl: string | null = null, logoUrl: string | null = null) => ({ name, imageUrl, logoUrl });

describe('venuePictures', () => {
  beforeEach(() => { h.venues = []; });

  it('finds a venue whatever its capitals and apostrophes', async () => {
    for (const name of ["The Nag's Head", 'The Nags Head', 'The Nag’s Head', 'THE NAGS HEAD', "the nag's head "]) {
      h.venues = [venue('The Nocturne', '/nocturne.jpg'), venue(name, '/nags.jpg')];
      expect(await venuePictures(["The Nag's Head"], 'Sydney'), name).toEqual([{ src: '/nags.jpg', isLogo: false }]);
    }
  });

  it('keeps the order asked for, and has nothing for a venue that isn’t there', async () => {
    h.venues = [venue("The Nag's Head", '/nags.jpg'), venue("The Nag's Head (copy)", '/copy.jpg'), venue('The Nocturne', '/nocturne.jpg')];
    expect((await venuePictures(['The Nocturne', 'The Hangout Bar', "The Nag's Head"], 'Sydney')).map((p) => p?.src)).toEqual(['/nocturne.jpg', undefined, '/nags.jpg']);
  });

  it('is the photo, the logo when there’s no photo, or nothing', async () => {
    h.venues = [venue('Both', '/photo.jpg', '/logo.jpg'), venue('Logo', ' ', '/logo.jpg'), venue('Neither', '', null)];
    expect(await venuePictures(['Both', 'Logo', 'Neither'], 'Sydney')).toEqual([{ src: '/photo.jpg', isLogo: false }, { src: '/logo.jpg', isLogo: true }, null]);
  });

  it('looks only in that city', async () => {
    await venuePictures(['The Nocturne'], 'Sydney');
    expect(h.where).toEqual({ city: { name: 'Sydney' } });
  });
});
