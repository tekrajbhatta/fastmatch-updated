import EventCard from '@/components/site/EventCard';
import { AllEventsLink, EVENT_CARDS, eventCard, type EventListItem } from '@/components/site/EventGrid';
import KeepPlace from '@/components/site/KeepPlace';
import { Container, Eyebrow } from '@/components/site/layout';

/** At the end of an event's page: a few others for the same ages (eventsNearAge, src/lib/eventDisplay.ts). */
export default function MoreEvents({ events, cantMake }: {
  events: EventListItem[];
  /** "9th": the day of the event the page is about, for someone who could book it. */
  cantMake: string | null;
}) {
  return (
    <section aria-labelledby="more-events-title" className="bg-white py-[clamp(48px,5.5vw,84px)]">
      <KeepPlace />
      <Container className="flex flex-col gap-7">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3.5">
          <div className="flex min-w-0 flex-col gap-2.5">
            {cantMake && <Eyebrow>Can&apos;t make the {cantMake}?</Eyebrow>}
            <h2 id="more-events-title" className="text-h2 text-balance text-ink">More events near your age</h2>
          </div>
          <AllEventsLink className="" />
        </div>
        <div className={EVENT_CARDS}>
          {events.map((e) => <EventCard key={e.id} event={eventCard(e)} heading="h3" />)}
        </div>
      </Container>
    </section>
  );
}
