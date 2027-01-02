'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { ButtonLink } from '@/components/site/button';
import ZoneNote from '@/components/site/ZoneNote';
import { firstSentence } from '@/lib/eventDisplay';

export interface EventCardProps {
  href: string;
  /** Where "Book a seat" goes, when that isn't `href`: the title then opens the event, and the button its price panel (members). */
  bookHref?: string;
  /** "Speed dating" */
  type: string;
  /** The event's own name, when it says more than its ages. */
  name: string | null;
  /** "Ages 45 to 60" */
  ages: string;
  /** "Tue", "9" and "Feb", on the event city's clock, as is the time. */
  weekday: string;
  day: string;
  month: string;
  /** "7 pm" */
  time: string;
  startsAt: string;
  city: string;
  venue: string;
  /** "162 St Johns Rd, Glebe, Sydney". Not on the card, only for the search on Upcoming Events. */
  address: string | null;
  suburb: string;
  /** Without one (or if it fails to load) the card shows a plain plum panel of the same size. */
  photo: { src: string; alt: string } | null;
  /** The card shows its first sentence. Left out when empty. */
  description: string | null;
  /** "$49" */
  price: string;
  /** What the price includes ("inc one drink"), or null. */
  offering: string | null;
  /** The member is booked in, or there's no place left (for them). */
  status: 'booked' | 'sold-out' | null;
}

/**
 * One event, on the homepage and every list of events: its photo, and a white
 * panel over the photo's lower edge with its date, type, ages, time, place,
 * the first sentence of its description and its price. "Book a seat" is the
 * card's one link, stretched over all of it (from the article, so the panel
 * must not be `relative`): a tap anywhere opens the event. (With `bookHref`
 * the title is that link, and the button one of its own.) The bottom row is
 * pushed down, so cards in a row line up.
 */
export default function EventCard({ event: e, heading: Heading = 'h2', eager = false }: {
  event: EventCardProps;
  /** The level its title has on the page. */
  heading?: 'h2' | 'h3';
  /** One of the first things on its page: its photo loads at once. */
  eager?: boolean;
}) {
  // The picture's address that failed to load, if any: remembered by address
  // so a card given a different picture later tries again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showPhoto = !!e.photo && e.photo.src !== failedSrc;
  // One that failed before this script was running told nobody: ask for it
  // again, so onError hears about it.
  const img = useRef<HTMLImageElement>(null);
  const src = e.photo?.src;
  useEffect(() => {
    if (src && img.current?.complete && !img.current.naturalWidth) img.current.src = src;
  }, [src]);
  const date = `${e.weekday} ${e.day} ${e.month}`;
  // For screen readers and search engines, which event the link is for.
  const which = <span className="sr-only">: {e.type}, {e.ages.toLowerCase()}, {date}, {e.venue}</span>;

  const twoLinks = !!e.bookHref && !e.status;

  return (
    <article className="group relative isolate flex flex-col">
      <div className="relative aspect-[16/10] w-full flex-none overflow-hidden rounded-card bg-plum">
        {showPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={img}
            src={e.photo!.src}
            alt={e.photo!.alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setFailedSrc(e.photo!.src)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>

      <div className="z-[1] mx-3.5 -mt-[52px] flex flex-1 flex-col rounded-[20px] border border-line bg-white p-[18px] text-ink-soft shadow-card transition-[border-color,box-shadow] group-hover:border-violet group-hover:shadow-[0_0_0_3px_rgba(91,26,153,0.22)]">
        <div className="flex items-center gap-3.5">
          <p className={`flex h-[78px] w-[66px] flex-none flex-col items-center justify-center gap-[3px] rounded-2xl font-bold leading-none text-plum ${e.status === 'sold-out' ? 'bg-lilac' : 'bg-lime'}`}>
            <span>{e.weekday}</span> <span className="text-[27px] font-extrabold tracking-[-0.03em]">{e.day}</span> <span>{e.month}</span>
          </p>
          <div className="min-w-0 flex-1 break-words">
            <p className="font-bold leading-[1.35] text-violet">{e.type}</p>
            <Heading className="mt-0.5 text-[26px] font-extrabold leading-[1.12] tracking-[-0.03em] text-ink">
              {twoLinks ? (
                <a href={e.href} aria-label={`View event: ${e.ages.toLowerCase()}, ${date}, ${e.venue}`} className="rounded-sm underline-offset-4 after:absolute after:inset-0 hover:underline focus-ring">{e.ages}</a>
              ) : e.ages}
            </Heading>
            {e.name && <p className="mt-1 font-bold leading-[1.35] text-ink">{e.name}</p>}
          </div>
        </div>
        <div className="mt-3.5 flex flex-col gap-1.5 break-words">
          <p className="flex items-start gap-2 leading-[1.45]">
            <Icon name="pin" size={18} strokeWidth={1.9} className="mt-[3px] text-violet" />
            <span className="min-w-0"><span className="font-bold text-ink">{e.time}<ZoneNote startsAt={e.startsAt} city={e.city} /></span> at {e.venue}, {e.suburb}</span>
          </p>
          {/* text-wrap: Safari's "pretty" lines would need a fifth one on a small phone, and cut it off. */}
          {e.description && <p className="line-clamp-4 text-wrap leading-[1.5] max-[359px]:line-clamp-5">{firstSentence(e.description)}</p>}
        </div>
        <div className="mt-auto pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
            {e.status === 'booked' ? (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-lime px-3 py-[7px] font-bold leading-[1.3] text-plum">
                <Icon name="check" size={16} strokeWidth={2.6} />Booked in
              </span>
            ) : (
              <p className="flex flex-col gap-px">
                <span className="text-[22px] font-extrabold leading-[1.15] tracking-[-0.015em] text-ink">{e.status === 'sold-out' ? 'Sold out' : e.price}</span>
                {!e.status && e.offering && <span className="text-sm font-semibold leading-[1.3]">{e.offering}</span>}
              </p>
            )}
            <ButtonLink
              href={twoLinks ? e.bookHref! : e.href}
              fullLoad
              size="card"
              variant={e.status ? 'secondary' : 'primary'}
              className={`!px-[clamp(13px,calc(25vw-70px),20px)] ${twoLinks ? 'relative z-[1]' : 'after:absolute after:inset-0'}`}
            >
              {e.status ? <>View event{which}</> : <>Book a seat{which}<Icon name="arrow-right" size={18} strokeWidth={2.2} className="max-[359px]:hidden" /></>}
            </ButtonLink>
          </div>
        </div>
      </div>
    </article>
  );
}
