import { cache } from 'react';
import { headers } from 'next/headers';
import { permanentRedirect } from 'next/navigation';
import { prisma } from './prisma';
import { eventNumberInSlug, eventPath } from './eventUrl';
import { PATH_HEADER } from './pathHeader';

// Opening an event's page by its web address (src/app/events/[eventId]/page.tsx).

/**
 * The event an address is for: by the number it ends with (eventUrl.ts), or by
 * the id. A number only finds a public event. Read once for the metadata and the page.
 */
export const findEvent = cache((slug: string) => {
  const number = eventNumberInSlug(slug);
  const include = { theme: true, city: true, venue: true } as const;
  return number === null
    ? prisma.event.findUnique({ where: { id: slug }, include })
    : prisma.event.findUnique({ where: { number, draft: false, visibility: 'PUBLIC' }, include });
});

/**
 * An address from before December 2026 (the event's id), or one with the
 * words from before an edit, goes on to the current one for good (308), with
 * whatever came after it (?code=…). A hidden or draft event keeps its id.
 *
 * Asked by the root layout as well as the page: once a page's "Loading…" has
 * been sent it's too late for a real redirect, which search engines need. The
 * page asks for links followed inside the site, where the layout doesn't run.
 */
export async function toCurrentEventAddress() {
  // Asked from inside the site (a link, or a refresh after logging in): the page sees to it, see MoveOn.tsx.
  if ((await headers()).get('sec-fetch-dest') === 'empty') return;
  const to = await currentEventAddress();
  if (to) permanentRedirect(to);
}

/** Where an event's old address goes on to. Null when it's the current one. */
export async function currentEventAddress() {
  const asked = /^\/events\/([^/?]+)\/?(\?.*)?$/.exec((await headers()).get(PATH_HEADER) ?? '');
  if (!asked) return null;
  const event = await findEvent(asked[1]);
  if (!event || event.draft || event.visibility !== 'PUBLIC') return null;
  const path = eventPath(event);
  return path === `/events/${asked[1]}` ? null : `${path}${asked[2] ?? ''}`;
}
