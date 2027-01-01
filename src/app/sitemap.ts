import type { MetadataRoute } from 'next';
import { AGE_PAGES } from '@/lib/agePages';
import { prisma } from '@/lib/prisma';
import { publicUpcomingWhere } from '@/lib/eventAvailability';
import { eventPath } from '@/lib/eventUrl';

/**
 * /sitemap.xml, for search engines: the public pages and every event a
 * visitor can see listed (publicUpcomingWhere, the same rule as the Upcoming
 * Events list, so a hidden, draft or cancelled event is never in it).
 *
 * Built on each request: it reads APP_URL and the database when it's asked
 * for, never at build time (the build has neither).
 */
export const dynamic = 'force-dynamic';

const PAGES: { path: string; changeFrequency: 'daily' | 'monthly' | 'yearly'; priority: number }[] = [
  { path: '/', changeFrequency: 'monthly', priority: 1 },
  { path: '/events', changeFrequency: 'daily', priority: 0.9 },
  ...AGE_PAGES.map(({ path }) => ({ path, changeFrequency: 'daily' as const, priority: 0.8 })),
  { path: '/how-speed-dating-works', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/about', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/contact', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.2 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.APP_URL ?? '').replace(/\/+$/, '');
  const events = await prisma.event.findMany({
    where: publicUpcomingWhere(),
    include: { theme: true, city: true },
    orderBy: { startsAt: 'asc' },
  });
  return [
    ...PAGES.map((p) => ({ url: `${site}${p.path}`, changeFrequency: p.changeFrequency, priority: p.priority })),
    ...events.map((e) => ({ url: `${site}${eventPath(e)}`, lastModified: e.updatedAt, changeFrequency: 'weekly' as const, priority: 0.7 })),
  ];
}
