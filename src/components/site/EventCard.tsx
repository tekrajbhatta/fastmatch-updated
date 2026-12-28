'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { ButtonLink, buttonClass } from '@/components/site/button';
import ZoneNote from '@/components/site/ZoneNote';

export interface EventCardProps {
  href: string;
  /** "Speed dating" */
  type: string;
  /** The event's own name, when it says more than its ages. */
  name: string | null;
  /** "Ages 45 to 60" */
  ages: string;
  /** "Tue 9 Feb" */
  date: string;
  /** "7 pm", on the event city's clock. */
  time: string;
  startsAt: string;
  city: string;
  venue: string;
  /** "162 St Johns Rd, Glebe, Sydney" */
  address: string | null;
  suburb: string;
  /** Without one (or if it fails to load) the card shows a plain plum panel of the same size. */
  photo: { src: string; alt: string } | null;
  /** Cut off after two lines. Left out when empty. */
  description: string | null;
  /** "$49" */
  price: string;
  /** What the price includes ("inc one drink"), or null. */
  offering: string | null;
  /** The member is booked in, or there's no place left (for them). */
  status: 'booked' | 'sold-out' | null;
}

/**
 * One event, on the homepage and Upcoming Events: its photo with the date
 * and suburb on it, its type and ages, venue, the opening of its description
 * and its price. "Book a seat" is the card's one link, stretched over all of
 * it, so a tap anywhere opens the event. The bottom row is pushed down, so
 * cards in a row line up.
 */
export default function EventCard({ event: e, heading: Heading = 'h2', eager = false, freshPage = false }: {
  event: EventCardProps;
  /** The level its title has on the page. */
  heading?: 'h2' | 'h3';
  /** One of the first things on its page: its photo loads at once. */
  eager?: boolean;
  /**
   * An ordinary link, which loads the event's page afresh. For a card on
   * another event's page: from one page to another of the same kind, React can
   * miss that the next one is ready, and the click then does nothing until
   * something else on the page changes (React 19.2, seen 28 Dec 2026).
   */
  freshPage?: boolean;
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
  // For screen readers and search engines, which event the link is for.
  const which = <span className="sr-only">: {e.type}, {e.ages.toLowerCase()}, {e.date}, {e.venue}</span>;

  const linkText = e.status ? <>View event{which}</> : <>Book a seat{which}<Icon name="arrow-right" size={18} strokeWidth={2.2} className="max-[339px]:hidden" /></>;
  const link = { href: e.href, className: '!px-[clamp(13px,calc(25vw-70px),20px)] after:absolute after:inset-0' };
  const look = { size: 'card', variant: e.status ? 'secondary' : 'primary' } as const;

  return (
    <article className="hover-card relative flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card">
      {/* The photo's own width sizes what's on it (cqi), so both badges fit on the narrowest card. */}
      <div className="relative aspect-[16/10] bg-plum bg-glow-plum [container-type:inline-size]">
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
        <div className="absolute inset-x-[clamp(8px,calc(25cqi-65.5px),14px)] bottom-[clamp(8px,calc(25cqi-65.5px),14px)] flex flex-wrap-reverse items-center justify-between gap-1.5 text-[clamp(14px,5.05cqi,16px)] leading-none">
          <span className="whitespace-nowrap rounded-full bg-lime px-[13px] py-2 font-extrabold text-plum">
            {e.date} · {e.time}<ZoneNote startsAt={e.startsAt} city={e.city} />
          </span>
          <span className="inline-flex items-center whitespace-nowrap rounded-full bg-night/[.86] px-3 py-2 font-bold text-white">
            {/* The pin gives way first, on a card under 340px. */}
            <Icon name="pin" size={16} strokeWidth={2.2} className="mr-[clamp(0px,calc((100cqi-340px)*999),7px)] w-[clamp(0px,calc((100cqi-340px)*999),16px)]" />
            {e.suburb}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-[22px] pb-[22px] pt-5 text-ink-soft">
        <div className="break-words">
          <p className="font-bold leading-[1.35] text-violet">{e.type}</p>
          <Heading className="mt-0.5 text-card text-ink">{e.ages}</Heading>
          {e.name && <p className="mt-1 font-bold leading-[1.35] text-ink">{e.name}</p>}
        </div>
        {/* text-wrap: Safari's "pretty" lines would put a short address on two. */}
        <p className="flex items-start gap-2 text-wrap break-words leading-[1.45]">
          <Icon name="pin" size={18} strokeWidth={1.9} className="mt-0.5 text-violet" />
          <span className="min-w-0">{e.venue}{e.address && <>,<br />{e.address}</>}</span>
        </p>
        {e.description && <p className="line-clamp-2 break-words leading-[1.55]">{e.description}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2.5">
          {e.status === 'booked' ? (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-lime px-3 py-[7px] font-bold leading-[1.3] text-plum">
              <Icon name="check" size={16} strokeWidth={2.6} />Booked in
            </span>
          ) : e.status === 'sold-out' ? (
            <span className="whitespace-nowrap rounded-full bg-ink/[.08] px-3 py-[7px] font-bold leading-[1.3]">Sold out</span>
          ) : (
            <p className="flex flex-col gap-px">
              <span className="text-card text-ink">{e.price}</span>
              {e.offering && <span className="text-sm font-semibold leading-[1.3]">{e.offering}</span>}
            </p>
          )}
          {freshPage
            ? <a {...link} className={`${buttonClass(look)} ${link.className}`}>{linkText}</a>
            : <ButtonLink {...link} {...look}>{linkText}</ButtonLink>}
        </div>
      </div>
    </article>
  );
}
