import { prisma } from '../prisma';
import { timeZoneForCity } from '../timezone';
import { eventInLink, linkLabel } from './clickLabels';

/** Names tracked blast links for the admin, reading the events they go to: url → "28-40 years, 11 Dec 2026". */
export async function linkNamer(urls: string[]): Promise<(url: string) => string> {
  const targets = urls.map(eventInLink);
  const ids = [...new Set(targets.flatMap((t) => t?.id ?? []))];
  const numbers = [...new Set(targets.flatMap((t) => t?.number ?? []))];
  const events = ids.length || numbers.length
    ? await prisma.event.findMany({
        where: { OR: [{ id: { in: ids } }, { number: { in: numbers } }] },
        select: { id: true, number: true, name: true, startsAt: true, city: { select: { name: true } } },
      })
    : [];
  return (url) => {
    const at = eventInLink(url);
    const e = at && events.find((x) => x.id === at.id || x.number === at.number);
    return linkLabel(url, e && {
      name: e.name,
      date: e.startsAt.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: timeZoneForCity(e.city?.name) }),
    });
  };
}
