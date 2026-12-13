import type { Metadata } from 'next';
import { prisma } from './prisma';
import { PAGE_SEO, siteUrl, withFallback, type PageKey, type SeoFields } from './seo';

/** Next's metadata from a page's wording: the tab and Google title, description, keywords, its one true address, and the card shown when it's shared. */
export function seoMetadata(seo: { [K in keyof SeoFields]: string }, path: string, image?: string | null): Metadata {
  const url = siteUrl(path);
  return {
    // absolute: the wording already says "FastMatch".
    title: { absolute: seo.metaTitle },
    description: seo.metaDescription,
    keywords: seo.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: seo.metaTitle, description: seo.metaDescription, url, siteName: 'FastMatch', locale: 'en_AU', type: 'website',
      ...(image ? { images: [siteUrl(image)] } : {}),
    },
  };
}

/** A public page's metadata: what's saved in /admin/seo, or its built-in wording (also if the saved wording can't be read). */
export async function pageMetadata(key: PageKey): Promise<Metadata> {
  const saved = await prisma.pageSeo.findUnique({ where: { pageKey: key } }).catch((err) => {
    console.error(`Couldn't read the SEO wording for "${key}"`, err);
    return null;
  });
  return seoMetadata(withFallback(saved, PAGE_SEO[key]), PAGE_SEO[key].path);
}
