import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLink, linkClass } from '@/components/site/button';
import EventCard from '@/components/site/EventCard';
import { AllEventsLink, EVENT_CARDS, eventCard } from '@/components/site/EventGrid';
import KeepPlace from '@/components/site/KeepPlace';
import { Container, PageHero, SectionTitle } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import NoEvents from '@/components/site/NoEvents';
import Points, { type Point } from '@/components/site/Points';
import Questions from '@/components/site/Questions';
import { onAgePage, type AgePageFrom } from '@/lib/agePages';
import { getCurrentMember } from '@/lib/auth';
import { upcomingEvents } from '@/lib/upcomingEvents';

interface Photo { src: string; alt: string; /** An object-position class. */ focus: string }

/**
 * "Speed dating for over 40s in Sydney", and the pages like it for the other
 * ages (src/lib/agePages.ts). They look alike, but each has its own words,
 * photos and questions, typed in its page file, and its own events: Google
 * treats near copies of one page as spam.
 */
export default async function AgePage({ from, lead, photo, points, advice, questions }: {
  from: AgePageFrom;
  lead: ReactNode;
  photo: Photo;
  /** Four short points, beside a photo. Without one they stand in two columns. */
  points: { title: string; items: Point[]; photo?: Photo };
  /** A heading and a few words on it. */
  advice: { title: string; text: ReactNode };
  questions: { question: string; answer: ReactNode }[];
}) {
  const member = await getCurrentMember();
  // Null when they can't be read: the rest of the page still shows.
  const all = await upcomingEvents(member).catch((err) => {
    console.error(`Couldn't read the upcoming events for Over ${from}s`, err);
    return null;
  });
  const events = all?.filter((e) => onAgePage(e, from));
  const beside = points.photo;

  return (
    <>
      <KeepPlace />
      <PageHero eyebrow={`Over ${from}s`} title={`Speed dating for over ${from}s in Sydney`} lead={lead} photo={photo} />

      <section aria-labelledby="events-title" className="bg-mist py-section">
        <Container className="flex flex-col gap-[26px]">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="flex min-w-0 flex-col gap-3">
              <SectionTitle id="events-title">Upcoming events for your age group</SectionTitle>
              <p className="text-[17px] leading-[1.6] text-ink-soft">You can book any event that includes your age.</p>
            </div>
            {!!all?.length && <AllEventsLink className="max-md:hidden" />}
          </div>
          {!events ? (
            <div className="mx-auto w-full max-w-sm"><LoadFailed /></div>
          ) : events.length === 0 ? (
            <NoEvents isLoggedIn={member !== null} title="There are no events for this age group listed right now." />
          ) : (
            <div className={EVENT_CARDS}>
              {events.map((e) => <EventCard key={e.id} event={eventCard(e)} heading="h3" />)}
            </div>
          )}
          {!!all?.length && <AllEventsLink className="self-start md:hidden" />}
        </Container>
      </section>

      <section aria-labelledby="points-title" className="py-section">
        {beside ? (
          <Container className="flex flex-col gap-x-[clamp(32px,5vw,80px)] gap-y-9 lg:flex-row lg:items-center">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-photo bg-plum md:max-lg:aspect-[2/1] lg:aspect-[4/3] lg:flex-[1_1_0]">
              <Image src={beside.src} alt={beside.alt} fill sizes="(min-width: 1440px) 600px, (min-width: 1024px) 42vw, 89vw" className={`object-cover ${beside.focus}`} />
            </div>
            <div className="flex min-w-0 flex-col gap-5 lg:flex-[1_1_0]">
              <SectionTitle id="points-title">{points.title}</SectionTitle>
              <Points items={points.items} />
            </div>
          </Container>
        ) : (
          <Container className="flex flex-col gap-5">
            <SectionTitle id="points-title">{points.title}</SectionTitle>
            <Points items={points.items} wide />
          </Container>
        )}
      </section>

      <section aria-labelledby="advice-title" className="bg-mist py-section">
        <Container className="flex flex-col gap-x-[clamp(40px,6vw,96px)] gap-y-5 lg:flex-row lg:items-start">
          <SectionTitle id="advice-title" className="lg:flex-[1_1_0]">{advice.title}</SectionTitle>
          <div className="flex min-w-0 flex-col gap-3.5 text-[17px] leading-[1.65] text-ink-soft lg:flex-[2_1_0]">{advice.text}</div>
        </Container>
      </section>

      <section aria-labelledby="questions-title" className="py-section">
        <Container className="flex flex-col gap-x-[clamp(40px,6vw,96px)] gap-y-7 lg:flex-row lg:items-start">
          <SectionTitle id="questions-title" className="lg:flex-[1_1_0]">Common questions</SectionTitle>
          <div className="flex min-w-0 flex-col gap-5 lg:flex-[2_1_0]">
            <Questions name="questions" items={questions} />
            <ArrowLink href="/how-speed-dating-works" className="self-start">See how speed dating works</ArrowLink>
          </div>
        </Container>
      </section>
    </>
  );
}

/** For a visitor none of the events suit: how to hear about new ones. Nothing for a member, who has chosen that already. */
export async function EventNews() {
  if (await getCurrentMember()) return null;
  return (
    <p>
      Nothing for your age yet? <Link href="/register" className={linkClass}>Sign up for free</Link> and tick the box for event news, and we&apos;ll tell you when new dates
      are added.
    </p>
  );
}
