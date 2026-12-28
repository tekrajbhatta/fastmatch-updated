import type { Metadata } from 'next';
import Image from 'next/image';
import type { IconName } from '@/components/Icon';
import { ANSWERS } from '@/components/site/answers';
import { ArrowLink } from '@/components/site/button';
import EventCard from '@/components/site/EventCard';
import { AllEventsLink, EVENT_CARDS, eventCard } from '@/components/site/EventGrid';
import KeepPlace from '@/components/site/KeepPlace';
import { Container, PageHero, SectionTitle } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import NoEvents from '@/components/site/NoEvents';
import Points from '@/components/site/Points';
import Questions from '@/components/site/Questions';
import { getCurrentMember } from '@/lib/auth';
import { forOver40sInSydney } from '@/lib/eventDisplay';
import { seoMetadata } from '@/lib/seoMetadata';
import { upcomingEvents } from '@/lib/upcomingEvents';

// For people in their 40s, 50s and 60s, and what they search for. The events
// on it are the ones on Upcoming Events that suit them.
export const generateMetadata = (): Metadata => seoMetadata({
  metaTitle: 'Speed Dating for Over 40s & 50s in Sydney | FastMatch',
  metaDescription: 'Speed dating in Sydney for singles in their 40s, 50s and 60s. See upcoming events by age group, date and venue, then book your place online.',
  keywords: '',
}, '/speed-dating-over-40s-sydney');

const EASIER: { icon: IconName; title: string; body: string }[] = [
  { icon: 'users', title: 'You know the age group before you book', body: "Every event has an age range, and it's on the event's page." },
  { icon: 'chat', title: 'No profile to write', body: 'There are no photos to choose and nothing to swipe. You meet the person, not the profile.' },
  { icon: 'smile', title: 'Friends count too', body: "Choose Friend for anyone whose company you enjoyed. If they chose you too, you'll each get the other's details." },
  { icon: 'lock', title: 'Nobody says no to your face', body: "You both choose privately on your phones, and we don't tell anyone who said no." },
];

const QUESTIONS = [
  { question: 'Do I need to be good with phones?', answer: 'No. You scan a code at the venue and tap Date, Friend or No. If you get stuck, ask our host.' },
  { question: "I'm divorced or widowed. Is that okay?", answer: "Of course. If you're single and ready to meet someone, you're welcome." },
  ANSWERS.alone,
];

export default async function Over40sPage() {
  const member = await getCurrentMember();
  // Null when they can't be read: the rest of the page still shows.
  const all = await upcomingEvents(member).catch((err) => {
    console.error("Couldn't read the upcoming events for Over 40s & 50s", err);
    return null;
  });
  const events = all?.filter(forOver40sInSydney);

  return (
    <>
      <KeepPlace />
      <PageHero
        eyebrow="Over 40s and 50s"
        title="Speed dating for over 40s and 50s in Sydney"
        lead={<>Meeting someone new after 40 shouldn&apos;t mean learning another app. Our events put you face to face with single people around your age, one five-minute conversation at&nbsp;a&nbsp;time.</>}
        photo={{ src: '/photos/event-couple-martini.jpg', alt: 'A silver-haired man smiling at a woman with short dark curls over a martini at a dark timber bar' }}
      />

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

      <section aria-labelledby="easier-title" className="py-section">
        <Container className="flex flex-col gap-x-[clamp(32px,5vw,80px)] gap-y-9 lg:flex-row lg:items-center">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-photo bg-plum md:max-lg:aspect-[2/1] lg:aspect-[4/3] lg:flex-[1_1_0]">
            <Image
              src="/photos/event-couple-pub-booth.jpg"
              alt="A woman with silver hair smiling at a man across a pub table, a beer between them"
              fill
              sizes="(min-width: 1440px) 600px, (min-width: 1024px) 42vw, 89vw"
              className="object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-5 lg:flex-[1_1_0]">
            <SectionTitle id="easier-title">What makes it easier</SectionTitle>
            <Points items={EASIER} />
          </div>
        </Container>
      </section>

      <section aria-labelledby="years-title" className="bg-mist py-section">
        <Container className="flex flex-col gap-x-[clamp(40px,6vw,96px)] gap-y-5 lg:flex-row lg:items-start">
          <SectionTitle id="years-title" className="lg:flex-[1_1_0]">Haven&apos;t been on a first date in years?</SectionTitle>
          <p className="min-w-0 text-[17px] leading-[1.65] text-ink-soft lg:flex-[2_1_0]">
            You don&apos;t need any practice. Say hello and talk for five minutes. If it doesn&apos;t flow, the next person is moments away. If it does, choose Date or Friend
            and we&apos;ll pass on your details if they did too.
          </p>
        </Container>
      </section>

      <section aria-labelledby="questions-title" className="py-section">
        <Container className="flex flex-col gap-x-[clamp(40px,6vw,96px)] gap-y-7 lg:flex-row lg:items-start">
          <SectionTitle id="questions-title" className="lg:flex-[1_1_0]">Common questions</SectionTitle>
          <div className="flex min-w-0 flex-col gap-5 lg:flex-[2_1_0]">
            <Questions name="questions" items={QUESTIONS} />
            <ArrowLink href="/how-speed-dating-works" className="self-start">See how speed dating works</ArrowLink>
          </div>
        </Container>
      </section>
    </>
  );
}
