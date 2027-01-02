import type { Metadata } from 'next';
import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { Instrument_Serif } from 'next/font/google';
import { getCurrentMember } from '@/lib/auth';
import { agesShort, agesText, bannerEvent, eventDateParts, nextThemedDates, suburbOf } from '@/lib/eventDisplay';
import { eventPrice } from '@/lib/price';
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo';
import { pageMetadata } from '@/lib/seoMetadata';
import { upcomingEvents } from '@/lib/upcomingEvents';
import { venuePictures } from '@/lib/venuePictures';
import HeroPhoto from '@/components/home/HeroPhoto';
import HomeBottomBar from '@/components/home/HomeBottomBar';
import HomeEvents from '@/components/home/HomeEvents';
import VenuePhoto from '@/components/home/VenuePhoto';
import { Icon, circleClass, type IconName } from '@/components/Icon';
import AgeLinks from '@/components/site/AgeLinks';
import { ANSWERS } from '@/components/site/answers';
import { ArrowLink, ButtonLink, linkClass } from '@/components/site/button';
import DateTile from '@/components/site/DateTile';
import { AllEventsLink, eventCard } from '@/components/site/EventGrid';
import JsonLd from '@/components/site/JsonLd';
import KeepPlace from '@/components/site/KeepPlace';
import { Container, Eyebrow } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import NoEvents from '@/components/site/NoEvents';
import Questions from '@/components/site/Questions';
import ScrollToHash from '@/components/site/ScrollToHash';
import Video from '@/components/site/Video';
import WatchButton from '@/components/site/WatchButton';
import ZoneNote from '@/components/site/ZoneNote';

// The public homepage. The events on it are the ones on Upcoming Events; the
// words are typed here. What Google and shared links show is edited in
// /admin/seo.
export const generateMetadata = (): Promise<Metadata> => pageMetadata('home');

// The slanted letters in two headings, and the couples' letters. Loaded here,
// as no other page uses them, and both with the page: when one comes late, the
// couples' cards get shorter and "How it works" jumps up.
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', display: 'swap' });
const slanted = `${serif.className} tracking-[-0.01em]`;
const quoteSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'normal', display: 'swap' });

type UpcomingEvent = Awaited<ReturnType<typeof upcomingEvents>>[number];

const STEPS: { icon: IconName; title: string; body: string; corner: string }[] = [
  {
    icon: 'calendar', title: 'Choose and book', corner: '-right-9 -top-9',
    body: 'Sign up free and confirm your email and mobile. There are no photos to upload and no profile to write. Then choose an event for your age group and pay online.',
  },
  {
    icon: 'timer', title: 'Meet face to face', corner: '-right-[52px] -top-7',
    body: 'Come at least 10 minutes before the start and scan the QR code to check in. You meet one person at a time, for five minutes each. After each conversation, choose Date, Friend or Not interested on your phone.',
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
  { photo: 'gallery-pair-orange-chairs', alt: 'A woman and a man talking in orange armchairs, with drinks and a candle on the table between them', width: 880, height: 1100, focus: 'object-[50%_30%]' },
  { photo: 'night-two-pairs-candlelight', alt: 'Two pairs talking beside a long table lit by candles', width: 900, height: 900, focus: 'object-center' },
  { photo: 'gallery-row-at-the-table', alt: 'Men and women talking across a long table in front of a red wall', width: 880, height: 1100, focus: 'object-[50%_62%]' },
];

// Letters from the old site's Testimonials page: real couples, and Gil said
// yes to using them (28 December 2026). Copied exactly: leave the words
// alone, and mark anything left out with "...".
const LETTERS = [
  { quote: "I met Gary that night and I am thrilled to say that we're getting married next Sunday!", name: 'Emma', from: 'Sydney' },
  { quote: '...last year I met the love of my life at one of your events and we are now happily married.', name: 'Melissa', from: 'Sydney' },
  { quote: 'I nearly pulled out on the day of the event as I was very nervous...', name: 'Carmen', from: 'Adelaide, who met her husband Tim that night' },
];

const REASONS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'users', title: 'Even numbers', body: 'The same number of places for women and men at every event.' },
  { icon: 'shield-check', title: 'Confirmed members', body: 'Members confirm their email and mobile before they can book.' },
  { icon: 'lock', title: 'Private choices', body: 'Date, Friend or Not interested, on your phone. Other guests only find out if you match.' },
  { icon: 'heart', title: 'Mutual matches only', body: "You only get each other's contact details if you both chose Date or Friend." },
];

// `venue` is its name under Venues in admin, where its picture comes from.
// `focus` keeps the signs whole in the photos they have now (January 2027).
const VENUES: { icon: IconName; venue: string; suburb: string; body: string; focus: string; mapsUrl: string }[] = [
  {
    icon: 'cocktail', venue: 'The Nocturne', suburb: 'Surry Hills', focus: 'object-[50%_40%]',
    body: 'A small cocktail bar at 557 Crown Street. We have the upstairs area to ourselves.',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=The+Nocturne+557+Crown+St+Surry+Hills+NSW',
  },
  {
    icon: 'pub-beer', venue: "The Nag's Head", suburb: 'Glebe', focus: 'object-[50%_46%]',
    body: 'A classic pub at 162 St Johns Road, with a gastropub menu and a good range of cocktails, beers and wines.',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=The+Nags+Head+162+St+Johns+Rd+Glebe+NSW',
  },
];

const QUESTIONS = [ANSWERS.alone, ANSWERS.wear, ANSWERS.evenNumbers, ANSWERS.choices, ANSWERS.cost];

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
  // None when they can't be read: each venue then shows its icon.
  const pictures = await venuePictures(VENUES.map((v) => v.venue), 'Sydney').catch((err) => {
    console.error("Couldn't read the venues' pictures for the homepage", err);
    return [];
  });
  // The one the ticket and the bar at the bottom offer: the first paid one this
  // visitor could still book. The photo behind the ticket is its own one too.
  const next = bannerEvent(events ?? []);
  const pictured = next ?? events?.[0];
  // They all are today. Once one isn't, the heading leaves the city out.
  const allInSydney = !events?.some((e) => e.city.name !== 'Sydney');

  // Under "How it works", shown in one of two places: beside the video from
  // 1024px, and after the three steps on smaller screens. Nothing to sign up
  // for once you're in.
  const signUpFree = !isLoggedIn && (
    <>
      <ButtonLink href="/register" size="section">Sign up for free<Icon name="arrow-right" strokeWidth={2.2} /></ButtonLink>
      <span className="text-center font-semibold leading-[1.3] text-ink-soft">Free to join · pay only when you book</span>
    </>
  );
  const whatToExpect = (
    <>New to speed dating? <Link href="/how-speed-dating-works" className={linkClass}>See what to expect</Link></>
  );

  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />
      <ScrollToHash />
      <KeepPlace />
      <TopBar events={events ?? []} />
      <Hero next={next} eventPhoto={pictured ? eventCard(pictured).photo : null} />

      {/* No space of its own at the top: it's white like the banner, whose space below would add to it. */}
      <section aria-labelledby="events-title" className="pb-section">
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
              <div className="flex flex-col items-start">
                <ButtonLink href="/events" variant="secondary" size="section" block className="md:hidden">See all events<Icon name="arrow-right" /></ButtonLink>
                <p className="mt-6 font-bold leading-[1.2] text-ink md:hidden">Speed dating by age</p>
                <AgeLinks />
              </div>
            </>
          )}
        </Container>
      </section>

      <section aria-labelledby="letters-title" className="bg-mist py-section">
        <Container className="flex flex-col gap-7">
          <h2 id="letters-title" className="text-balance text-h2-home text-ink">Couples who met at FastMatch</h2>
          {/* On a phone they're swiped sideways, and the edge of the next one shows. The room above and below is for their shadows. */}
          <div
            role="group"
            aria-labelledby="letters-title"
            className="grid gap-5 desk:grid-cols-3 max-md:-mx-[clamp(20px,5.5vw,80px)] max-md:-mb-[50px] max-md:-mt-[22px] max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-[clamp(20px,5.5vw,80px)] max-md:gap-3 max-md:overflow-x-auto max-md:overflow-y-hidden max-md:overscroll-x-contain max-md:px-[clamp(20px,5.5vw,80px)] max-md:pb-[50px] max-md:pt-[22px] max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden"
          >
            {LETTERS.map(({ quote, name, from }) => (
              <figure key={name} className="flex min-w-0 flex-col gap-[18px] rounded-card border border-line bg-white p-[clamp(24px,2.6vw,34px)] shadow-card max-md:w-[min(82vw,420px)] max-md:flex-none max-md:snap-start">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-blush text-match"><Icon name="heart" size={24} /></span>
                <blockquote className={`${quoteSerif.className} text-[clamp(26px,2.3vw,32px)] leading-[1.22] tracking-[-0.01em] text-ink`}>“{quote}”</blockquote>
                <figcaption className="mt-auto font-semibold leading-[1.4] text-ink-soft"><span className="font-bold text-ink">{name}</span>, {from}</figcaption>
              </figure>
            ))}
          </div>
          <p className="leading-[1.55] text-ink-soft">From letters sent to us after FastMatch&apos;s earlier events.</p>
        </Container>
      </section>

      {/* Links to /#how-it-works come here. "Watch how it works" at the top goes to #watch (WatchButton). */}
      <section id="how-it-works" aria-labelledby="how-title" className="py-section">
        <Container className="flex flex-col items-center gap-9">
          <div id="watch" className="flex w-full flex-col items-center gap-9 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.395fr)] lg:gap-14">
            <div className="flex flex-col items-center gap-3 text-center lg:items-start lg:text-left">
              <Eyebrow>How it works</Eyebrow>
              <h2 id="how-title" className="text-balance text-h2-home text-ink">How FastMatch speed dating works</h2>
              <p className="max-w-[34em] text-balance text-[17px] leading-[1.6] text-ink-soft">Three steps, from signing up free to getting your matches.</p>
              <div className="mt-4 flex flex-col items-start gap-4 max-lg:hidden">
                {signUpFree && <div className="flex flex-wrap items-center gap-x-[18px] gap-y-3">{signUpFree}</div>}
                <p className="text-[17px] leading-[1.6] text-ink-soft">{whatToExpect}</p>
              </div>
            </div>
            <div id="watch-video" className="w-full max-w-[900px] lg:max-w-none rounded-[35px] border border-line bg-white p-1.5 shadow-step md:rounded-[41px] md:p-3">
              <Video lazy className="rounded-panel" />
            </div>
          </div>
          <ol className="flex w-full flex-wrap items-stretch justify-center gap-4 md:gap-6">
            {STEPS.map(({ icon, title, body, corner }, i) => (
              <li
                key={title}
                className="relative grid min-w-0 flex-[1_1_300px] grid-cols-[48px_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 overflow-hidden rounded-panel border border-line bg-white px-6 py-[22px] shadow-step md:flex md:flex-col md:items-stretch md:gap-2.5 md:px-[34px] md:pb-[38px] md:pt-[34px]"
              >
                <Icon name={icon} size={176} strokeWidth={0.9} className={`absolute rotate-[10deg] text-[#F1EBF6] max-md:hidden ${corner}`} />
                <span className={`relative flex h-12 w-12 flex-none items-center justify-center rounded-full md:h-16 md:w-16 ${circleClass(icon)}`}>
                  <Icon name={icon} size={32} className="h-6 w-6 md:h-8 md:w-8" />
                </span>
                <h3 className="relative text-step text-ink md:mt-3.5">{i + 1}. {title}</h3>
                <p className="relative col-span-2 text-[17px] leading-[1.6] text-ink-soft">{body}</p>
              </li>
            ))}
          </ol>
          {signUpFree && <div className="flex flex-wrap items-center justify-center gap-x-[18px] gap-y-3 lg:hidden">{signUpFree}</div>}
          <p className="text-center text-[17px] leading-[1.6] text-ink-soft lg:hidden">{whatToExpect}</p>
        </Container>
      </section>

      <section aria-labelledby="night-title" className="bg-mist py-section">
        <Container className="flex flex-col gap-7">
          <h2 id="night-title" className="text-balance text-h2-home text-ink">What a night actually looks like</h2>
          <div className="grid grid-cols-2 items-start gap-3.5 md:grid-cols-4">
            {NIGHT_PHOTOS.map(({ photo, alt, width, height, focus }) => (
              // Square, so a landscape photo's source needs up to 1.5× the box's width.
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
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-[clamp(32px,5vw,80px)]">
            <h3 className="text-step text-ink md:text-h2 lg:w-[24%] lg:flex-none lg:pt-3.5">Built on trust</h3>
            <ul className="grid min-w-0 flex-1 md:grid-cols-2 md:gap-x-[clamp(24px,3vw,48px)]">
              {REASONS.map(({ icon, title, body }) => (
                <li key={title} className="flex items-start gap-4 border-t border-line py-4">
                  <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${circleClass(icon)}`}><Icon name={icon} size={26} /></span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <h4 className="text-title text-ink">{title}</h4>
                    <p className="leading-[1.55] text-ink-soft">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section aria-labelledby="venues-title" className="py-section">
        <Container className="flex flex-col gap-7">
          <h2 id="venues-title" className="text-balance text-h2-home text-ink">Where we meet in Sydney</h2>
          <div className="grid gap-4 md:grid-cols-2 md:gap-5">
            {VENUES.map(({ icon, venue, suburb, body, focus, mapsUrl }, i) => {
              const name = `${venue}, ${suburb}`;
              const which = <span className="sr-only">: {name}</span>;
              return (
                <div key={name} className="flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card desk:flex-row">
                  <VenuePhoto picture={pictures[i]} alt={name} focus={focus} icon={icon} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-[22px] pb-3 pt-[18px] desk:justify-center desk:px-7 desk:py-5">
                    <h3 className="text-card text-ink">{name}</h3>
                    <p className="text-[17px] leading-[1.6] text-ink-soft">{body}</p>
                    <div className="flex flex-wrap gap-x-[18px] desk:gap-x-5">
                      <ArrowLink href="/events">See events here{which}</ArrowLink>
                      {/* Like an ArrowLink, with a pin. */}
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex min-h-[44px] items-center gap-2 leading-[1.3]`}>
                        Open in Maps{which}<Icon name="pin" size={18} strokeWidth={2.2} />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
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
          <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-4 max-md:basis-full">
            <Questions name="home-questions" items={QUESTIONS} />
            <ArrowLink href="/how-speed-dating-works" className="self-start">See all questions and answers</ArrowLink>
          </div>
        </Container>
      </section>

      <section aria-labelledby="closing-title" className="bg-plum py-[clamp(56px,6vw,96px)] text-white">
        <Container className="flex flex-wrap items-center justify-between gap-x-12 gap-y-7">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-3.5 max-md:basis-full">
            <h2 id="closing-title" className="text-balance text-[clamp(25px,calc(20.4px+1.69vw),42px)] font-extrabold leading-[1.02] tracking-[-0.035em]">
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
 * puts the bar at the top of the body. On a phone it's one short line, all of
 * it a link; one too long for a small phone ends in "…".
 */
function TopBar({ events }: { events: UpcomingEvent[] }) {
  const themed = nextThemedDates(events);
  if (!themed) return null;
  return (
    <div className="order-first bg-lime text-plum print:hidden">
      <Link href="/events" className="flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap px-4 font-bold leading-[1.3] underline decoration-2 underline-offset-4 focus-ring-on-lime focus-visible:-outline-offset-[5px] md:hidden">
        <span className="truncate py-1.5">{themed.short}</span><span className="sr-only">. See all events</span><Icon name="arrow-right" size={16} strokeWidth={2.2} className="flex-none" />
      </Link>
      <Container className="flex min-h-[44px] flex-wrap items-center justify-center gap-x-3.5 text-center font-bold leading-[1.3] max-md:hidden">
        <span>{themed.title} · <span className="min-[360px]:whitespace-nowrap">{themed.dates}</span></span>{' '}
        <Link href="/events" className="whitespace-nowrap rounded-sm underline decoration-2 underline-offset-4 focus-ring-on-lime md:inline-flex md:min-h-[44px] md:items-center md:gap-1.5">
          See all events<Icon name="arrow-right" size={16} strokeWidth={2.2} />
        </Link>
      </Container>
    </div>
  );
}

/**
 * The words and the next event's photo with its ticket on it. Side by side
 * on a desktop, the photo under the words on a tablet. On a phone the photo
 * comes straight after the heading: the words' own box goes away (contents)
 * and `order` puts everything in one column.
 */
function Hero({ next, eventPhoto }: { next: UpcomingEvent | undefined; eventPhoto: { src: string; alt: string } | null }) {
  const shape = 'block aspect-[35/24] w-full rounded-hero object-cover md:aspect-auto md:h-[480px] desk:aspect-[28/25] desk:h-auto';
  // For when no event has a photo. One photo in two crops: a phone never downloads the taller one.
  const alt = 'A man and a woman smiling at each other across a white table, with more pairs talking in rows behind them';
  const { props: { srcSet: tall } } = getImageProps({ src: '/photos/hero-pairs-at-long-tables.jpg', alt, width: 1344, height: 1200, sizes: '100vw' });
  const { props: photo } = getImageProps({ src: '/photos/hero-pairs-at-long-tables-mobile.jpg', alt, width: 1050, height: 720, sizes: '89vw', priority: true });

  return (
    <section aria-labelledby="hero-title" className="overflow-hidden bg-white">
      <Container className="flex flex-col gap-[18px] pb-section pt-5 md:gap-10 md:pt-[clamp(36px,3.6vw,64px)] desk:flex-row desk:items-center desk:gap-[clamp(32px,4.5vw,72px)]">
        <div className="contents md:flex md:min-w-0 md:flex-col md:gap-6 desk:flex-[1.3_1_560px]">
          <p className="inline-flex items-center gap-2.5 self-start rounded-full bg-lilac py-[7px] pl-[7px] pr-4 font-bold leading-tight text-plum">
            <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-lime"><Icon name="shield-check" size={16} /></span>
            Established 1999
          </p>
          <div className="flex flex-col gap-2">
            {/* Each on one line at every width: 52px and 32px on a desktop (the user), and never wider than a phone. */}
            <h1 id="hero-title" className="text-balance text-[min(8.1vw,calc(23.2px+2.25vw),52px)] font-extrabold leading-[1.03] tracking-[-0.035em] text-ink">Speed dating in Sydney</h1>
            {/* The old site's words (Gil, 1 January 2027). */}
            <p className={`${slanted} text-[min(5.4vw,calc(14.1px+1.4vw),32px)] leading-[1.15] text-match`}>Real&nbsp;people. Real&nbsp;conversations. Real&nbsp;matches.</p>
          </div>
          <p className="max-w-[30em] text-[19px] leading-[1.6] text-ink-soft max-md:order-2">
            Meet singles in your age group in one evening, five minutes at a time. On your phone, choose who you&apos;d like to see again, and we&apos;ll email your
            matches after midnight.
          </p>
          <div className="flex gap-2.5 max-md:order-3 max-md:flex-col max-md:items-start md:gap-3">
            <ButtonLink href="/events" size="hero" className="max-md:min-h-[56px] max-md:px-5 max-md:text-[17px]">
              Find your night<Icon name="arrow-right" strokeWidth={2.2} />
            </ButtonLink>
            <WatchButton />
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
          <div className="relative">
            <HeroPhoto photo={eventPhoto} className={shape}>
              <picture>
                <source media="(min-width: 1200px)" srcSet={tall} sizes="(min-width: 1440px) 511px, 36vw" />
                <source media="(min-width: 768px)" srcSet={tall} sizes="89vw" />
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <img {...photo} className={`${shape} md:object-[50%_18%]`} />
              </picture>
            </HeroPhoto>
            {/* On a phone it's right above the ticket: at the top it covered two faces. */}
            <p className={`absolute inline-flex items-center gap-2 rounded-full bg-night/[.86] px-[15px] py-2.5 font-extrabold leading-none text-lime md:right-4 md:top-4 ${next ? 'max-md:bottom-[52px] max-md:right-3' : 'max-md:bottom-4 max-md:right-4'}`}>
              <Icon name="timer" size={18} strokeWidth={2.2} />5-minute dates
            </p>
          </div>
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
        <p className="font-bold leading-[1.35] text-violet">Coming up · <span className="sr-only">{weekday} {day} {month}, </span>{time}<ZoneNote startsAt={startsAt} city={city} /></p>
        <p className="text-lg font-extrabold leading-[1.2] tracking-[-0.006em] text-ink">{agesText(event)}</p>
        <p className="leading-[1.3] text-ink-soft">{where}&nbsp;· <strong className="font-bold text-ink">{eventPrice(Number(event.cost))}</strong></p>
      </div>
      <ButtonLink href={event.path} fullLoad size="sm" className="!min-h-[46px] max-md:flex-[1_1_100%]">
        Book a seat<span className="sr-only">: {event.theme.name}, {agesText(event).toLowerCase()}</span><Icon name="arrow-right" size={18} strokeWidth={2.2} className="md:hidden" />
      </ButtonLink>
    </div>
  );
}

/** The next event again, at the bottom of the screen all the way down the page (on a phone, after the event cards), and above the footer at its end. */
function NextEventBar({ event }: { event: UpcomingEvent }) {
  const { weekday, day, month, time, startsAt, city, where } = nextEvent(event);
  const ages = agesText(event);
  return (
    <HomeBottomBar>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 font-medium leading-[1.35] text-ink-soft">
        <span className="whitespace-nowrap rounded-full bg-lime px-[clamp(10px,calc(10vw-26px),13px)] py-2 font-extrabold leading-none text-plum">
          {weekday} {day} {month}
          <span className="max-[359px]:hidden md:hidden"> · <span className="max-[411px]:hidden">Ages </span>{agesShort(event)}</span>
          <span className="max-md:hidden"> · {time}<ZoneNote startsAt={startsAt} city={city} /></span>
        </span>
        <span className="max-md:hidden">
          <strong className="font-bold text-ink">Coming up: {ages.toLowerCase()}</strong>
          <span className="max-[1099px]:hidden"> · {where}</span>
        </span>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <ButtonLink href="/events" variant="secondary" size="card" className="max-lg:hidden">See all events</ButtonLink>
        <ButtonLink href={event.path} fullLoad size="card" className="!px-[clamp(15px,calc(23vw-67.8px),22px)]">
          Book a seat<span className="sr-only">: {event.theme.name}, {ages.toLowerCase()}, {weekday} {day} {month}</span><Icon name="arrow-right" size={18} strokeWidth={2.2} className="max-md:hidden" />
        </ButtonLink>
      </div>
    </HomeBottomBar>
  );
}
