import { prisma } from './prisma';

/** A venue's picture: its photo ("Venue image" in admin), or its logo when it has no photo. */
export interface VenuePicture { src: string; isLogo: boolean }

/** Small letters and no apostrophes: admin may say "The Nags Head" for The Nag's Head. */
const plain = (name: string) => name.toLowerCase().replace(/['’‘`]/g, '').trim();

/**
 * The pictures these venues have in admin, in the same order: null for one
 * without a picture, or that isn't there. Found by name and city, as their ids
 * aren't the same on every copy of the site. Read only.
 */
export async function venuePictures(names: string[], city: string): Promise<(VenuePicture | null)[]> {
  const venues = await prisma.venue.findMany({
    where: { city: { name: city } },
    select: { name: true, imageUrl: true, logoUrl: true },
  });
  return names.map((name) => {
    const venue = venues.find((v) => plain(v.name) === plain(name));
    const image = venue?.imageUrl?.trim();
    const logo = venue?.logoUrl?.trim();
    if (image) return { src: image, isLogo: false };
    return logo ? { src: logo, isLogo: true } : null;
  });
}
