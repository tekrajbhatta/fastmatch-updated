import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Icon, circleClass, type IconName } from '@/components/Icon';
import { ANSWERS } from '@/components/site/answers';
import { ButtonLink, linkClass } from '@/components/site/button';
import JsonLd from '@/components/site/JsonLd';
import { Container, Eyebrow, SectionTitle } from '@/components/site/layout';
import Questions from '@/components/site/Questions';
import { Ul } from '@/components/site/text';
import Video from '@/components/site/Video';
import { faqJsonLd } from '@/lib/faqJsonLd';
import { seoMetadata } from '@/lib/seoMetadata';

// What a first-timer wants to know before paying. Everything here matches how
// the site and the Terms work: change them together. No number of people:
// an event's maximums are private. The lead and the five steps are Gil's own
// words ("How speed dating works at Fastmatch.pdf", 31 December 2026), except
// the lead's last sentence, about the video (the user, 1 January 2027).
export const generateMetadata = (): Metadata => seoMetadata({
  metaTitle: 'How Speed Dating Works: What to Expect | FastMatch',
  metaDescription: 'First time speed dating? See how a FastMatch event in Sydney runs, from check-in to matches, with answers on cost, ages and coming alone.',
  keywords: '',
}, '/how-speed-dating-works');

const STEPS: { icon: IconName; title: ReactNode; body: ReactNode }[] = [
  {
    icon: 'calendar', title: 'Before the event',
    body: (
      <>
        <p>Sign up for free and confirm your email and mobile. There are no photos to upload and no profile to write.</p>
        <p>Choose an event that suits your age bracket, and pay for your place by credit / debit card. We&apos;ll email your confirmation straight away, and a reminder a day or two before.</p>
        <p>Charge your phone. You&apos;ll use it to check in and make your choices.</p>
      </>
    ),
  },
  {
    icon: 'qr-code', title: 'When you arrive',
    body: (
      <p>
        Come at least 10 minutes before the start, so there&apos;s time to get a drink and settle in. Scan the QR code at the venue to check in, and you&apos;ll see your
        badge number for the event. Check-in opens an hour before the start.
      </p>
    ),
  },
  {
    icon: 'timer', title: <>Your <span className="whitespace-nowrap">5-minute</span> conversations</>,
    body: (
      <>
        <p>
          When it&apos;s time to begin, your host will introduce themselves and give you a quick rundown on how the event will work. You will talk to one person at a time, for
          5 minutes each. You don&apos;t have to look around for anyone to talk to because each round seats you with someone new.
        </p>
        <p>
          <strong className="text-ink">HINT</strong> - Don&apos;t ask every person you meet where they live and what they do for work... BORING!! Ask questions that will promote
          a discussion and not one-word answers, like &lsquo;How&apos;s your week been?&rsquo;, &lsquo;What do you do for fun?&rsquo;, &lsquo;Where would we be going if we
          travelled somewhere together?&rsquo;
        </p>
      </>
    ),
  },
  {
    icon: 'lock', title: 'Date, Friend or Not Interested',
    body: (
      <>
        <p>After each conversation, make your choice on your phone:</p>
        <Ul>
          <li><b>Date:</b> you&apos;re interested and you see some potential.</li>
          <li><b>Friend:</b> you&apos;d like to stay in touch as friends.</li>
          <li><b>Not interested:</b> it&apos;s not a match for you.</li>
        </Ul>
        <p>
          Tap <strong className="text-ink">Submit matches</strong> when you&apos;ve finished the event and you are happy with all your choices. Matches will be sent out after
          midnight that night. Only those who match either as a &lsquo;date&rsquo; or &lsquo;friend&rsquo; will receive your contact details.
        </p>
      </>
    ),
  },
  {
    icon: 'heart', title: 'Your matches',
    body: (
      <>
        <p>
          We work out the matches at midnight and email everyone who checked in. If you both chose &lsquo;Date&rsquo;, it&apos;s a Date match. If you both chose
          &lsquo;Friend&rsquo;, or one of you chose &lsquo;Date&rsquo; and the other chose &lsquo;Friend&rsquo;, then it&apos;s a Friend match.
        </p>
        <p>
          All mutual matches will receive each other&apos;s name, mobile and email. What happens next is up to the two of you. Your matches also stay on
          your <strong className="text-ink">My Match History</strong> page for 6 months.
        </p>
      </>
    ),
  },
];

const A = ANSWERS;
const QUESTIONS = [
  { title: 'Coming along', items: [A.alone, A.nervous, A.wear, A.prepare, A.friends] },
  { title: 'Choosing an event', items: [A.whichEvents, A.evenNumbers, A.accessible] },
  { title: 'Cost and changes', items: [A.cost, A.drink, A.cancel, A.weCancel] },
  { title: 'Choices and matches', items: [A.choices, A.matches, A.matchesSee, A.noMatch, A.app, A.photos] },
];

export default function HowSpeedDatingWorksPage() {
  return (
    <>
      <JsonLd data={faqJsonLd(QUESTIONS.flatMap((group) => group.items))} />
      {/* On a phone one column: words, video, button. Beside each other, the button is under the words. */}
      <section className="bg-white">
        <Container className="grid gap-6 py-[clamp(36px,4.4vw,64px)] lg:grid-cols-[1fr_1.38fr] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-14 lg:gap-y-0">
          <div className="flex min-w-0 flex-col gap-3.5 lg:row-start-2">
            <Eyebrow>What to expect</Eyebrow>
            <h1 className="text-h1 text-balance text-ink">How speed dating works at FastMatch</h1>
            <p className="max-w-[28em] text-intro text-ink-soft">
              You sit down with one person, talk for five minutes, choose if you&apos;d like to meet that person again, then move on to the next person.{' '}
              <br className="max-lg:hidden" />Watch the video, or read it step by step below.
            </p>
          </div>
          <div className="min-w-0 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:self-center"><Video className="rounded-hero" /></div>
          <div className="lg:row-start-3 lg:mt-[26px]"><ButtonLink href="/events" size="section">See all events<Icon name="arrow-right" strokeWidth={2.2} /></ButtonLink></div>
        </Container>
      </section>

      <section aria-label="Step by step" className="bg-mist py-section">
        <Container className="flex flex-col items-start gap-8">
          <ol className="flex w-full flex-col gap-4 md:gap-5">
            {STEPS.map(({ icon, title, body }, i) => (
              <li key={icon} className="flex flex-col gap-x-[clamp(32px,4vw,64px)] gap-y-4 rounded-panel border border-line bg-white p-[clamp(24px,3vw,40px)] shadow-card lg:flex-row">
                <div className="flex min-w-0 items-center gap-4 max-[359px]:gap-3 lg:flex-[1_1_0] lg:self-start">
                  <span aria-hidden="true" className={`flex h-14 w-14 flex-none items-center justify-center rounded-full max-[359px]:h-11 max-[359px]:w-11 md:h-16 md:w-16 ${circleClass(icon)}`}><Icon name={icon} size={30} /></span>
                  <h2 className="min-w-0 text-balance text-step text-ink"><span className="text-violet">{i + 1}.</span> {title}</h2>
                </div>
                <div className="flex min-w-0 flex-col gap-3.5 text-[17px] leading-[1.65] text-ink-soft lg:flex-[1.7_1_0]">{body}</div>
              </li>
            ))}
          </ol>
          <ButtonLink href="/events" size="section">See all events<Icon name="arrow-right" strokeWidth={2.2} /></ButtonLink>
        </Container>
      </section>

      <section aria-labelledby="questions-title" className="py-section">
        <Container className="flex flex-col gap-x-[clamp(40px,6vw,96px)] gap-y-8 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-col gap-3.5 lg:sticky lg:top-[calc(var(--header-h)+40px)] lg:flex-[1_1_0]">
            <Eyebrow>Before you book</Eyebrow>
            <SectionTitle id="questions-title">Common questions</SectionTitle>
            <Image
              src="/photos/event-pairs-at-tables.jpg" width={1400} height={928} sizes="(min-width: 1440px) 395px, (min-width: 1024px) 28vw, 89vw"
              alt="A woman and a man laughing across a table over a glass of wine and a beer, with more pairs talking behind them"
              className="mt-3 aspect-[4/3] w-full rounded-panel object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-10 lg:flex-[2_1_0]">
            {QUESTIONS.map(({ title, items }) => (
              <div key={title} className="flex flex-col gap-4">
                <h3 className="text-step text-ink">{title}</h3>
                <Questions name="questions" items={items} heading="h4" />
              </div>
            ))}
            <p className="text-[17px] leading-[1.6] text-ink-soft">Still have a question? <Link href="/contact" className={linkClass}>Contact us</Link></p>
          </div>
        </Container>
      </section>
    </>
  );
}
