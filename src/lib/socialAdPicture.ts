import sharp from 'sharp';

/** The Social Ads page's small picture, from the Ad Maker's JPEG: re-made by sharp, as every upload is, so it's only ever a picture. */
export async function adPicture(dataUrl: string | undefined): Promise<Buffer | null> {
  if (!dataUrl) return null;
  try {
    return await sharp(Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'), { limitInputPixels: 4_000_000 })
      .resize({ width: 560, withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer();
  } catch {
    return null; // the ad still saves
  }
}
