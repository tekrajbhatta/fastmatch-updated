import { Container, PageHero } from '@/components/site/layout';
import { eventDescription, eventPhoto } from '@/lib/eventFallbacks';
import { formatPrice } from '@/lib/price';
import { formatEventForViewer } from '@/lib/timezone';
import { offeringLabel } from '@/lib/eventOffering';
import { venueLineWithCity } from '@/lib/venue';

/**
 * An event's details, made on the server: the first view of its page for a
 * logged-out visitor (and a search engine), in the places the page itself
 * shows them, until the page has loaded with its booking panel
 * (src/app/events/[eventId]/EventPage.tsx).
 */
export default function EventPreview({ event }: {
  event: {
    name: string; description: string | null; photoUrl: string | null; startsAt: Date; ageMin: number; ageMax: number; cost: string; offering: string;
    theme: { name: string }; city: { name: string };
    venue: { name: string; address: string | null; logoUrl: string | null; imageUrl: string | null; description: string | null };
  };
}) {
  const when = formatEventForViewer(event.startsAt, event.city.name);
  const photo = eventPhoto(event);
  const description = eventDescription(event);
  const offering = offeringLabel(event.offering);
  return (
    <>
      <PageHero
        back={{ href: '/events', label: 'Back to upcoming events' }}
        size="event"
        eyebrow={event.theme.name}
        title={event.name}
        lead={venueLineWithCity(event.venue, event.city.name)}
        aside={event.venue.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={event.venue.logoUrl} alt={event.venue.name} className="h-16 w-16 shrink-0 rounded-2xl bg-white object-contain p-2 md:h-24 md:w-24" />
        ) : undefined}
      />
      <section className="pb-[clamp(56px,6.7vw,96px)] pt-[clamp(20px,3.9vw,56px)]">
        <Container className="flex flex-wrap items-start justify-center gap-[clamp(24px,4.4vw,64px)]">
          {(photo || description) && (
            <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-[clamp(20px,2.2vw,32px)]">
              {photo && (
                <div className="aspect-[16/7] overflow-hidden rounded-bubble bg-[#E9E0EF]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt={event.name} className="block h-full w-full object-cover" />
                </div>
              )}
              {description && (
                <div className="max-w-[660px] whitespace-pre-line text-[clamp(17px,1.3vw,19px)] leading-[1.65] text-[#3E3548] text-pretty">{description}</div>
              )}
            </div>
          )}
          <aside className="min-w-0 flex-[0_1_420px]">
            <div className="flex flex-col gap-5 rounded-[28px] border border-line bg-white p-[clamp(20px,2vw,28px)] shadow-[0_24px_48px_-28px_rgba(45,24,72,0.4)]">
              <dl className="flex flex-col">
                <div className="border-b border-line pb-4">
                  <dt className="text-sm font-semibold text-ink-600">Date &amp; time</dt>
                  <dd className="mt-1 text-lg font-bold leading-[1.4] text-ink-900">{when.longDate}, {when.time}</dd>
                </div>
                <div className="pt-4">
                  <dt className="text-sm font-semibold text-ink-600">Ages</dt>
                  <dd className="mt-1 text-lg font-bold leading-[1.4] text-ink-900">{event.ageMin}–{event.ageMax}</dd>
                </div>
              </dl>
              <div className="rounded-[20px] bg-plum-50 p-5">
                <p className="text-sm font-semibold text-ink-600">Ticket price</p>
                <p className="mt-1 font-display text-[44px] font-extrabold leading-none tracking-[-0.02em] text-plum-700">{formatPrice(event.cost)}</p>
                {offering && <p className="mt-2 text-[15px] font-semibold text-ink-900">{offering}</p>}
              </div>
            </div>
          </aside>
        </Container>
      </section>
    </>
  );
}
