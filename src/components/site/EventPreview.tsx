import EventDetails, { VisitorNotes, type ShownEvent } from '@/components/site/EventDetails';

/**
 * An event's page made on the server: the first view of it for a logged-out
 * visitor (and a search engine), until the page has loaded with its booking
 * panel (src/app/events/[eventId]/EventPage.tsx). Pale shapes keep the place
 * of the code box and the button, so nothing jumps.
 */
export default function EventPreview({ event, soldOut, evenPlaces }: {
  event: ShownEvent & { fastmatchDiscounts: boolean };
  soldOut: boolean;
  evenPlaces: boolean;
}) {
  return (
    <EventDetails
      event={event}
      whatToExpect={!event.noMatches}
      evenPlaces={evenPlaces}
      panel={
        <>
          <div aria-hidden="true" className="flex flex-col gap-[18px]">
            {event.fastmatchDiscounts && !soldOut && <div className="h-[112.2px] py-[27px]"><div className="h-[52px] rounded-field bg-lilac" /></div>}
            <div className="h-14 rounded-full bg-lilac" />
          </div>
          {!soldOut && <VisitorNotes event={event} />}
        </>
      }
    />
  );
}
