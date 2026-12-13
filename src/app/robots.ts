import type { MetadataRoute } from 'next';

/**
 * /robots.txt: search engines may read the public pages, not the admin, the
 * members' own pages, the API or pages reached from emailed links (their
 * addresses carry tokens). What the public pages load for themselves stays
 * readable (the longest rule wins, so these beat '/api/'): Google runs the
 * pages' code, and with the events blocked it saw "We couldn't connect"
 * instead of the list, and reported /events as an error (Dec 2026). The API's
 * answers are kept out of search results by X-Robots-Tag (next.config.mjs).
 *
 * Built on each request, from APP_URL.
 */
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const site = (process.env.APP_URL ?? '').replace(/\/+$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/uploads/', '/api/events', '/api/cities', '/api/auth/me'],
        disallow: [
          '/admin',
          '/account',
          '/api/',
          '/matches',
          '/feedback',
          '/tell-a-friend',
          '/events/*/checkin',
          '/events/*/booked',
          '/verify-email',
          '/verify-mobile',
          '/reset-password',
          '/set-password',
          '/complete-signup',
          '/unsubscribe',
          '/optout',
        ],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
