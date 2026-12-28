import type { Metadata } from 'next';
import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { Instrument_Serif } from 'next/font/google';
import { getCurrentMember } from '@/lib/auth';
import { agesShort, agesText, eventDateParts, nextThemedDates, suburbOf } from '@/lib/eventDisplay';
import { formatPrice } from '@/lib/price';
import { organizationJsonLd } from '@/lib/seo';
import { pageMetadata } from '@/lib/seoMetadata';
import { upcomingEvents } from '@/lib/upcomingEvents';
import HomeEvents from '@/components/home/HomeEvents';
import { Icon, type IconName } from '@/components/Icon';
import { ButtonLink, linkClass } from '@/components/site/button';
import DateTile from '@/components/site/DateTile';
import { eventCard } from '@/components/site/EventGrid';
import JsonLd from '@/components/site/JsonLd';
import { Container, Eyebrow } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import NoEvents from '@/components/site/NoEvents';
import Questions from '@/components/site/Questions';
import ScrollToHash from '@/components/site/ScrollToHash';
import ZoneNote from '@/components/site/ZoneNote';

// The public homepage. The events on it are the ones on Upcoming Events; the
// words are typed here. What Google and shared links show is edited in
// /admin/seo.
export const generateMetadata = (): Promise<Metadata> => pageMetadata('home');

// The slanted letters in two headings, and the couples' letters further down
// (their font can wait). Loaded here, as no other page uses them.
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', display: 'swap' });
const slanted = `${serif.className} tracking-[-0.01em]`;
const quoteSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'normal', display: 'swap', preload: false });

type UpcomingEvent = Awaited<ReturnType<typeof upcomingEvents>>[number];

const STEPS: { icon: IconName; title: string; body: string; corner: string }[] = [
  {
    icon: 'calendar', title: 'Choose and book', corner: '-right-9 -top-9',
    body: 'Sign up free and confirm your email and mobile. There are no photos to upload and no profile to write. Then choose an event for your age group and pay online.',
  },
  {
    icon: 'timer', title: 'Meet face to face', corner: '-right-[52px] -top-7',
    body: 'Come at least 10 minutes before the start and scan the QR code to check in. You meet one person at a time, for five minutes each. After each conversation, choose Date, Friend or No on your phone.',
  },
  {
    icon: 'heart', title: 'Get your matches', corner: '-right-[52px] -top-7',
    body: "Matches are worked out at midnight after the event, and we email them to you. If it's mutual, you each get the other's name, mobile and email. They're also on your My Match History page.",
  },
];

// FastMatch's own photos, from its events: only these belong under "What a
// night actually looks like". Shown square, `focus` keeping the faces in.
const NIGHT_PHOTOS = [
  { photo: 'p6_greens_floral', alt: 'Couple chatting across a table at a FastMatch night', width: 900, height: 675, focus: 'object-[60%_50%]' },
  { photo: 'p1_white_dress', alt: 'Woman laughing during a speed date', width: 900, height: 596, focus: 'object-[45%_50%]' },
  { photo: 'p7_formal_event', alt: 'Pairs talking at long tables', width: 900, height: 596, focus: 'object-[62%_50%]' },
  { photo: 'p4_pink_shirt', alt: 'Woman smiling at her date', width: 900, height: 596, focus: 'object-[85%_50%]' },
];

const FACTS = [
  { figure: '1999', caption: 'The year we were established' },
  { figure: '5 min', caption: 'Every date, face to face' },
  { figure: 'Midnight', caption: 'When your matches are worked out' },
  { figure: 'Mutual', caption: "Contact details only when it's mutual" },
];

// Letters from the old site's Testimonials page: real couples, and Gil said
// yes to using them (28 December 2026). Copied exactly: leave the words
// alone, and mark anything left out with "...".
const LETTERS = [
  { quote: "I met Gary that night and I am thrilled to say that we're getting married next Sunday!", name: 'Emma', from: 'Sydney' },
  { quote: '...last year I met the love of my life at one of your events and we are now happily married.', name: 'Melissa', from: 'Sydney' },
  { quote: 'I nearly pulled out on the day of the event as I was very nervous...', name: 'Carmen', from: 'Adelaide, who met her husband Tim that night' },
];

const GALLERY = [
  { photo: 'gallery-woman-laughing', alt: 'A blonde woman laughing in conversation at a bar', width: 880, height: 1100 },
  { photo: 'gallery-friends-laughing', alt: 'A woman and a man laughing over drinks and a candle', width: 880, height: 1100 },
  { photo: 'gallery-clinking-glasses', alt: 'People clinking glasses across a bar table, a woman smiling in the middle', width: 717, height: 896 },
  { photo: 'gallery-couple-white-wine', alt: 'A man and a woman talking over white wine at a small round table', width: 717, height: 896 },
];

const REASONS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'users', title: 'Even numbers', body: 'The same number of places for women and men at every event.' },
  { icon: 'shield-check', title: 'Confirmed members', body: 'Members confirm their email and mobile before they can book.' },
  { icon: 'lock', title: 'Private choices', body: 'Date, Friend or No, on your phone. Other guests only find out if you match.' },
  { icon: 'heart', title: 'Mutual matches only', body: "You only get each other's contact details if you both chose Date or Friend." },
];

const VENUES: { icon: IconName; name: string; body: string }[] = [
  { icon: 'cocktail', name: 'The Nocturne, Surry Hills', body: 'A small cocktail bar at 557 Crown Street. We have the upstairs area to ourselves.' },
  { icon: 'pub-beer', name: "The Nag's Head, Glebe", body: 'A classic pub at 162 St Johns Road, with a gastropub menu and a good range of cocktails, beers and wines.' },
];

const QUESTIONS = [
  { question: 'Can I come on my own?', answer: "Yes. You don't need to bring anyone, and you won't have to work the room: each round seats you with the next person." },
  { question: 'What should I wear?', answer: "It's entirely up to you. Smart casual is always a safe bet." },
  {
    question: 'Will there be the same number of women and men?',
    answer: "Every event has the same number of places for women and men. Now and then someone can't make it on the day, so the numbers can be slightly different.",
  },
  {
    question: 'Who can see my choices?',
    answer: "Other guests can't. Someone only finds out that you chose Date or Friend if they chose you too. Our own staff can see choices, so they can run the event and help you if something goes wrong.",
  },
  {
    question: 'How much does it cost?',
    answer: "Most events are $49, including GST, and the price is on every event's page. It's free to join FastMatch, and there's no subscription.",
  },
];

export default async function HomePage() {
  // getCurrentMember() is cache()'d, so asking again here costs nothing on
  // top of the root layout's own lookup for the header.
  const member = await getCurrentMember();
  const isLoggedIn = member !== null;
  // Null when they can't be read: the rest of the page still shows.
  const events = await upcomingEvents(member).catch((err) => {
    console.error("Couldn't read the upcoming events for the homepage", err);
    return null;
  });
  // The one the ticket and the bar at the bottom offer: the first this
  // visitor could still book.
  const next = events?.find((e) => !e.bookedByMe && !e.soldOut && !e.fullForYou);
  // They all are today. Once one isn't, the heading leaves the city out.
  const allInSydney = !events?.some((e) => e.city.name !== 'Sydney');

  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <ScrollToHash />
      <TopBar events={events ?? []} />
      <Hero next={next} />

      <section aria-labelledby="events-title" className="py-section">
        <Container className="flex flex-col gap-[26px]">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="flex min-w-0 flex-col gap-3">
              <Eyebrow>Book a seat</Eyebrow>
              <h2 id="events-title" className="text-balance text-h2-home text-ink">Upcoming speed dating events{allInSydney && ' in Sydney'}</h2>
              <p className="max-w-[34em] text-[17px] leading-[1.6] text-ink-soft">Every event is for a set age group. Pick one that includes your age.</p>
            </div>
            {!!events?.length && <AllEventsLink className="max-md:hidden" />}
          </div>
          {events === null ? (
            <div className="mx-auto w-full max-w-sm"><LoadFailed /></div>
          ) : events.length === 0 ? (
            <NoEvents isLoggedIn={isLoggedIn} />
          ) : (
            <>
              <HomeEvents events={events.map((e) => ({ id: e.id, ageMin: e.ageMin, ageMax: e.ageMax, card: eventCard(e) }))} />
              <AllEventsLink className="self-start md:hidden" />
            </>
          )}
        </Container>
      </section>

      {/* The id is where the visitors' menu goes (SiteChrome). */}
      <section id="how-it-works" aria-labelledby="how-title" className="bg-mist py-section">
        <Container className="flex flex-col items-center gap-9">
          <div className="flex flex-col items-center gap-3 text-center">
            <Eyebrow>How it works</Eyebrow>
            <h2 id="how-title" className="text-balance text-h2-home text-ink">How FastMatch speed dating works</h2>
            <p className="max-w-[34em] text-balance text-[17px] leading-[1.6] text-ink-soft">Three steps, from signing up free to getting your matches.</p>
          </div>
          <ol className="flex w-full flex-wrap items-stretch justify-center gap-4 md:gap-6">
            {STEPS.map(({ icon, title, body, corner }, i) => (
              <li
                key={title}
                className="relative flex min-w-0 flex-[1_1_300px] flex-col gap-2.5 overflow-hidden rounded-panel border border-[#E8DDF5] bg-white bg-glow-step px-6 pb-7 pt-[26px] shadow-[0_1px_2px_rgba(62,10,99,0.12),0_18px_44px_rgba(62,10,99,0.12)] md:px-[34px] md:pb-[38px] md:pt-[34px]"
              >
                <Icon name={icon} size={176} strokeWidth={0.9} className={`absolute rotate-[10deg] text-[#E3D5F6] ${corner}`} />
                <span className="relative flex h-16 w-16 flex-none items-center justify-center rounded-full bg-lime text-plum shadow-[0_10px_22px_rgba(169,209,47,0.38)]">
                  <Icon name={icon} size={32} />
                </span>
                <h3 className="relative mt-3.5 text-step text-ink md:text-[26px]"><span className="text-violet">{i + 1}.</span> {title}</h3>
                <p className="relative text-[17px] leading-[1.6] text-ink-soft">{body}</p>
              </li>
            ))}
          </ol>
          {/* Nothing to sign up for once you're in. */}
          {!isLoggedIn && (
            <div className="flex flex-wrap items-center justify-center gap-x-[18px] gap-y-3">
              <ButtonLink href="/register" size="section">Sign up for free<Icon name="arrow-right" strokeWidth={2.2} /></ButtonLink>
              <span className="text-center font-semibold leading-[1.3] text-ink-soft">Free to join · pay only when you book</span>
            </div>
          )}
        </Container>
      </section>

      <section aria-labelledby="night-title" className="py-section">
        <Container className="flex flex-col gap-7">
          <div className="flex flex-col gap-3">
            <Eyebrow>Real people, real conversations</Eyebrow>
            <h2 id="night-title" className="text-balance text-h2-home text-ink">What a night actually looks like</h2>
          </div>
          <div className="grid grid-cols-2 items-start gap-3.5 md:grid-cols-4">
            {NIGHT_PHOTOS.map(({ photo, alt, width, height, focus }) => (
              // Square from landscape photos, so the source needs about 1.5× the box's width.
              <Image
                key={photo}
                src={`/photos/${photo}.jpg`}
                alt={alt}
                width={width}
                height={height}
                sizes="(min-width: 1440px) 465px, (min-width: 768px) 33vw, 65vw"
                className={`aspect-square w-full rounded-photo object-cover even:mt-9 ${focus}`}
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-3.5">
            {FACTS.map(({ figure, caption }) => (
              <li key={figure} className="flex min-w-0 flex-[1_1_220px] flex-col gap-2 rounded-photo bg-lilac px-6 py-[22px]">
                <span className="text-[clamp(30px,2.8vw,40px)] font-extrabold leading-none tracking-[-0.035em] text-ink">{figure}</span>
                <span className="font-semibold leading-[1.4] text-ink-soft">{caption}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="letters-title" className="pb-section">
        <Container className="flex flex-col gap-7">
          <h2 id="letters-title" className="text-balance text-h2-home text-ink">Couples who met at FastMatch</h2>
          <div className="grid gap-5 desk:grid-cols-3">
            {LETTERS.map(({ quote, name, from }) => (
              <figure key={name} className="flex min-w-0 flex-col gap-[18px] rounded-card border border-line bg-white p-[clamp(24px,2.6vw,34px)] shadow-card">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-lilac text-plum"><Icon name="heart" size={24} /></span>
                <blockquote className={`${quoteSerif.className} text-[clamp(26px,2.3vw,32px)] leading-[1.22] tracking-[-0.01em] text-ink`}>“{quote}”</blockquote>
                <figcaption className="mt-auto font-semibold leading-[1.4] text-ink-soft"><span className="font-bold text-ink">{name}</span>, {from}</figcaption>
              </figure>
            ))}
          </div>
          <p className="leading-[1.55] text-ink-soft">From letters sent to us after FastMatch&apos;s earlier events.</p>
        </Container>
      </section>

      <section aria-labelledby="why-title" className="bg-mist py-section">
        <Container className="flex flex-wrap items-center gap-x-[clamp(32px,5vw,80px)] gap-y-10">
          <div className="grid min-w-0 flex-[1_1_440px] grid-cols-2 items-start gap-3.5 max-md:basis-full">
            {GALLERY.map(({ photo, alt, width, height }) => (
              <Image
                key={photo}
                src={`/photos/${photo}.jpg`}
                alt={alt}
                width={width}
                height={height}
                sizes="(min-width: 1440px) 295px, (min-width: 1040px) 21vw, 44vw"
                className="aspect-[4/5] w-full rounded-photo object-cover even:mt-9"
              />
            ))}
          </div>
          <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-5 max-md:basis-full">
            <Eyebrow>Why FastMatch</Eyebrow>
            <h2 id="why-title" className="text-balance text-h2-home text-ink">Built on trust</h2>
            <ul className="flex flex-col">
              {REASONS.map(({ icon, title, body }) => (
                <li key={title} className="flex items-start gap-4 border-t border-line py-4">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name={icon} size={26} /></span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <h3 className="text-[19px] font-extrabold leading-[1.25] tracking-[-0.006em] text-ink">{title}</h3>
                    <p className="leading-[1.55] text-ink-soft">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <ButtonLink href="/events" size="section" className="self-start">See all events<Icon name="arrow-right" strokeWidth={2.2} /></ButtonLink>
          </div>
        </Container>
      </section>

      <section aria-labelledby="venues-title" className="py-section">
        <Container className="flex flex-col gap-7">
          <div className="flex flex-col gap-3">
            <Eyebrow>Venues</Eyebrow>
            <h2 id="venues-title" className="text-balance text-h2-home text-ink">Where we meet in Sydney</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {VENUES.map(({ icon, name, body }) => (
              <div key={name} className="flex items-start gap-[18px] rounded-card border border-line bg-white p-[clamp(24px,2.6vw,34px)] shadow-card">
                <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name={icon} size={26} /></span>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <h3 className="text-card text-ink">{name}</h3>
                  <p className="text-[17px] leading-[1.6] text-ink-soft">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="questions-title" className="bg-mist py-section">
        <Container className="flex flex-wrap items-start gap-x-[clamp(40px,6vw,96px)] gap-y-8">
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
            <Eyebrow>Before you book</Eyebrow>
            <h2 id="questions-title" className="text-balance text-h2-home text-ink">Common questions</h2>
            <p className="leading-[1.55] text-ink-soft">
              Can&apos;t see yours? <Link href="/contact" className={linkClass}>Send us a message</Link> and we&apos;ll get back to you.
            </p>
          </div>
          <div className="min-w-0 flex-[2_1_560px] max-md:basis-full"><Questions name="home-questions" items={QUESTIONS} /></div>
        </Container>
      </section>

      <section aria-labelledby="closing-title" className="relative overflow-hidden bg-plum py-[clamp(56px,6vw,96px)] text-white">
        <div aria-hidden="true" className="absolute -right-[8%] -top-[60%] aspect-square w-[56%] rounded-full bg-[radial-gradient(closest-side,rgba(194,235,75,0.2),transparent)]" />
        <Container className="relative flex flex-wrap items-center justify-between gap-x-12 gap-y-7">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-3.5 max-md:basis-full">
            <h2 id="closing-title" className="text-balance text-[clamp(36px,4.2vw,62px)] font-extrabold leading-[1.02] tracking-[-0.035em]">
              Five minutes with someone could <em className={`${slanted} whitespace-nowrap text-lime`}>change your life.</em>
            </h2>
            <p className="text-lg leading-normal text-on-plum">Pick an event for your age group and book online.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/events" size="section" onDark>Find your night<Icon name="arrow-right" strokeWidth={2.2} /></ButtonLink>
            {!isLoggedIn && <ButtonLink href="/register" variant="light" size="section" onDark>Sign up for free</ButtonLink>}
          </div>
        </Container>
      </section>

      {next && <NextEventBar event={next} />}
    </>
  );
}

/**
 * The lime bar above the header, with the next special events ("Valentine's
 * Day speed dating in Sydney · 9 & 10 February"). Only while some are coming
 * up. On this page <main> has no box of its own (SiteChrome), so order-first
 * puts the bar at the top of the body.
 */
function TopBar({ events }: { events: UpcomingEvent[] }) {
  const themed = nextThemedDates(events);
  if (!themed) return null;
  return (
    <div className="order-first bg-lime text-plum print:hidden">
      <Container className="flex min-h-[44px] flex-wrap items-center justify-center gap-x-3.5 text-center font-bold leading-[1.3] max-md:block max-md:pb-2.5 max-md:pt-[9px] max-md:leading-normal">
        <span>{themed.title} · <span className="min-[360px]:whitespace-nowrap">{themed.dates}</span></span>{' '}
        <Link href="/events" className="whitespace-nowrap rounded-sm underline decoration-2 underline-offset-4 focus-ring-on-lime max-md:ml-2 max-md:py-3 md:inline-flex md:min-h-[44px] md:items-center md:gap-1.5">
          See all events<Icon name="arrow-right" size={16} strokeWidth={2.2} className="max-md:ml-[5px] max-md:inline max-md:align-[-3px]" />
        </Link>
      </Container>
    </div>
  );
}

/**
 * The words and the photo with the next event's ticket on it. Side by side
 * on a desktop, the photo under the words on a tablet. On a phone the photo
 * comes straight after the heading: the words' own box goes away (contents)
 * and `order` puts everything in one column.
 */
function Hero({ next }: { next: UpcomingEvent | undefined }) {
  // One photo in two crops: a phone never downloads the taller one.
  const alt = 'A man and a woman smiling at each other across a candlelit bar table, with more pairs talking in a row behind them';
  const { props: { srcSet: tall } } = getImageProps({ src: '/photos/hero-speed-dating-row.jpg', alt, width: 1344, height: 1200, sizes: '100vw' });
  const { props: photo } = getImageProps({ src: '/photos/hero-speed-dating-row-mobile.jpg', alt, width: 1050, height: 720, sizes: '89vw', priority: true });

  return (
    <section aria-labelledby="hero-title" className="overflow-hidden bg-white bg-glow-hero">
      <Container className="flex flex-col gap-[18px] pb-11 pt-6 md:gap-10 md:py-[clamp(44px,4.6vw,84px)] desk:flex-row desk:items-center desk:gap-[clamp(32px,4.5vw,72px)]">
        <div className="contents md:flex md:min-w-0 md:flex-col md:gap-6 desk:flex-[1.3_1_560px]">
          <p className="inline-flex items-center gap-2.5 self-start rounded-full bg-lilac py-[7px] pl-[7px] pr-4 font-bold leading-tight text-plum">
            <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-lime"><Icon name="shield-check" size={16} /></span>
            Established 1999
          </p>
          <h1 id="hero-title" className="text-[clamp(34px,11.8vw,46px)] font-extrabold leading-none tracking-[-0.035em] text-ink md:text-[clamp(46px,5vw,74px)]">
            Speed dating <br />in Sydney, <br /><em className={`${slanted} text-violet`}>face to face.</em>
          </h1>
          <p className="max-w-[30em] text-[19px] leading-[1.6] text-ink-soft max-md:order-2">
            Meet singles in your age group in one evening, five minutes at a time. On your phone, choose who you&apos;d like to see again, and we&apos;ll email your
            matches after midnight.
          </p>
          <div className="flex flex-wrap gap-2.5 max-md:order-3 md:gap-3">
            <ButtonLink href="/events" size="hero" className="max-md:min-h-[56px] max-md:px-5 max-md:text-[17px]">
              Find your night<Icon name="arrow-right" strokeWidth={2.2} />
            </ButtonLink>
            <ButtonLink href="/#how-it-works" variant="secondary" size="hero" className="max-md:min-h-[56px] max-md:px-[18px]">How it works</ButtonLink>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-3 max-md:order-4">
            {['Free to join', 'No subscription', 'No app to download'].map((point) => (
              <li key={point} className="inline-flex items-center gap-2.5 font-semibold leading-[1.3] text-ink">
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name="check" size={14} strokeWidth={2.6} /></span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative min-w-0 max-md:order-1 desk:flex-[1_1_400px]">
          <picture>
            <source media="(min-width: 1200px)" srcSet={tall} sizes="(min-width: 1440px) 511px, 36vw" />
            <source media="(min-width: 768px)" srcSet={tall} sizes="89vw" />
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <img {...photo} className="block aspect-[35/24] w-full rounded-hero object-cover md:aspect-auto md:h-[480px] md:object-[50%_18%] desk:aspect-[28/25] desk:h-auto" />
          </picture>
          <p className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full bg-night/[.86] px-[15px] py-2.5 font-extrabold leading-none text-lime">
            <Icon name="timer" size={18} strokeWidth={2.2} />5-minute dates
          </p>
          {next && <NextEventTicket event={next} />}
        </div>
      </Container>
    </section>
  );
}

/** What the ticket and the bar say about the next event. */
function nextEvent(e: UpcomingEvent) {
  return {
    ...eventDateParts(e.startsAt, e.city.name),
    startsAt: e.startsAt.toISOString(),
    city: e.city.name,
    where: `${e.venue.name}, ${suburbOf(e.venue.address, e.city.name)}`,
  };
}

/** A ticket for the next event: on the photo, or half over its bottom edge on a phone. */
function NextEventTicket({ event }: { event: UpcomingEvent }) {
  const { weekday, day, month, time, startsAt, city, where } = nextEvent(event);
  return (
    <div className="relative mx-3 -mt-11 flex flex-wrap items-center gap-x-3.5 gap-y-3 rounded-photo bg-white p-3.5 shadow-float md:absolute md:bottom-4 md:left-4 md:m-0 md:w-[min(468px,calc(100%-32px))]">
      <DateTile weekday={weekday} day={day} month={month} />
      <div className="flex min-w-0 flex-[1_1_136px] flex-col gap-[3px] break-words">
        <p className="font-bold leading-[1.35] text-violet">Next event · <span className="sr-only">{weekday} {day} {month}, </span>{time}<ZoneNote startsAt={startsAt} city={city} /></p>
        <p className="text-lg font-extrabold leading-[1.2] tracking-[-0.006em] text-ink">{agesText(event)}</p>
        <p className="leading-[1.3] text-ink-soft">{where}&nbsp;· <strong className="font-bold text-ink">{formatPrice(Number(event.cost))}</strong></p>
      </div>
      <ButtonLink href={event.path} size="sm" className="!min-h-[46px] max-md:flex-[1_1_100%]">
        Book a seat<span className="sr-only">: {event.theme.name}, {agesText(event).toLowerCase()}</span><Icon name="arrow-right" size={18} strokeWidth={2.2} className="md:hidden" />
      </ButtonLink>
    </div>
  );
}

/** The next event again, at the bottom of the screen all the way down the page, and above the footer at its end. */
function NextEventBar({ event }: { event: UpcomingEvent }) {
  const { weekday, day, month, time, startsAt, city, where } = nextEvent(event);
  const ages = agesText(event);
  return (
    <div data-bottom-bar className="sticky bottom-0 z-[5] border-t border-line bg-white shadow-[0_-10px_30px_rgba(62,10,99,0.12)] print:hidden">
      <Container className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2.5 py-3 max-md:px-4 md:gap-x-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 font-medium leading-[1.35] text-ink-soft">
          <span className="whitespace-nowrap rounded-full bg-lime px-[clamp(10px,calc(10vw-26px),13px)] py-2 font-extrabold leading-none text-plum">
            {weekday} {day} {month}
            <span className="max-[359px]:hidden md:hidden"> · <span className="max-[411px]:hidden">Ages </span>{agesShort(event)}</span>
            <span className="max-md:hidden"> · {time}<ZoneNote startsAt={startsAt} city={city} /></span>
          </span>
          <span className="max-md:hidden">
            <strong className="font-bold text-ink">Next event: {ages.toLowerCase()}</strong>
            <span className="max-[1099px]:hidden"> · {where}</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href="/events" variant="secondary" size="card" className="max-lg:hidden">See all events</ButtonLink>
          <ButtonLink href={event.path} size="card" className="!px-[clamp(15px,calc(23vw-67.8px),22px)]">
            Book a seat<span className="sr-only">: {event.theme.name}, {ages.toLowerCase()}, {weekday} {day} {month}</span><Icon name="arrow-right" size={18} strokeWidth={2.2} className="max-md:hidden" />
          </ButtonLink>
        </div>
      </Container>
    </div>
  );
}

function AllEventsLink({ className }: { className: string }) {
  return (
    <Link href="/events" className={`${linkClass} inline-flex min-h-[44px] items-center gap-2 leading-[1.3] ${className}`}>
      See all events<Icon name="arrow-right" size={18} strokeWidth={2.2} />
    </Link>
  );
}
