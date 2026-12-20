import { prisma } from './prisma';
import { canSeeCity, type Staff } from './staff';

/** The saved ads they may see: Gil all of them, a franchisee only their own. */
export const adScope = (staff: Staff) => (staff.isAdmin ? {} : { createdById: staff.member.id });

/** What an ad needs from its event (src/lib/socialAd.ts). */
export const AD_EVENT_SELECT = {
  id: true, number: true, name: true, cityId: true, startsAt: true, ageMin: true, ageMax: true, maxMen: true, maxWomen: true, ratingAudience: true, status: true,
  theme: { select: { name: true } }, venue: { select: { name: true } }, city: { select: { name: true } },
} as const;

/** An event to make an ad for; null when there's none, or it's outside a franchisee's locations. */
export async function adEvent(staff: Staff, id: string) {
  const event = await prisma.event.findUnique({ where: { id }, select: AD_EVENT_SELECT });
  return event && canSeeCity(staff, event.cityId) ? event : null;
}
