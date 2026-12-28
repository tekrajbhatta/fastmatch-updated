import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon, type IconName } from '@/components/Icon';
import { ANSWERS } from '@/components/site/answers';
import { ButtonLink, linkClass } from '@/components/site/button';
import { Container, Eyebrow, PageHero, SectionTitle } from '@/components/site/layout';
import Questions from '@/components/site/Questions';
import { Ul } from '@/components/site/text';
import { seoMetadata } from '@/lib/seoMetadata';

// What a first-timer wants to know before paying. Everything here matches how
// the site and the Terms work: change them together. No number of people:
// an event's maximums are private.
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
        <p>Sign up free and confirm your email and mobile. There are no photos to upload and no profile to write.</p>
        <p>Choose an event that includes your age and pay for your place by card. We&apos;ll email your confirmation straight away, and a reminder a day or two before.</p>
        <p>Charge your phone. You&apos;ll use it to check in and make your choices.</p>
      </>
    ),
  },
  {
    icon: 'qr-code', title: 'When you arrive',
    body: (
      <p>
        Come at least 10 minutes before the start, so there&apos;s time to get a drink and settle in. Scan the QR code at the venue to check in, and you&apos;ll see your
        number for the event. Check-in opens an hour before the start.
      </p>
    ),
  },
  {
    icon: 'timer', title: <>Your <span className="whitespace-nowrap">five-minute</span> conversations</>,
    body: (
      <>
        <p>You talk to one person at a time, for five minutes each. You don&apos;t have to walk up to anyone, because each round seats you with someone new.</p>
        <p>There&apos;s no script. Start with the simple things: how your week&apos;s been, what you do for fun, where you&apos;d go tomorrow if you could.</p>
      </>
    ),
  },
  {
    icon: 'lock', title: 'Date, Friend or No',
    body: (
      <>
        <p>After each conversation, make your choice on your phone:</p>
        <Ul>
          <li><b>Date:</b> you&apos;re interested and you see some potential.</li>
          <li><b>Friend:</b> you&apos;d like to stay in touch as friends.</li>
          <li><b>No:</b> it&apos;s not a match for you.</li>
        </Ul>
        <p>
          Tap <strong className="text-ink">Submit matches</strong> when you&apos;ve finished. You can change your choices and submit again until midnight. Other guests only
          find out what you chose if you match, and we don&apos;t tell anyone who said no.
        </p>
      </>
    ),
  },
  {
    icon: 'heart', title: 'Your matches',
    body: (
      <>
        <p>
          We work out the matches at midnight and email everyone who checked in. If you both chose Date, it&apos;s a Date match. If you both said yes and at least one of you
          chose Friend, it&apos;s a Friend match.
        </p>
        <p>
          Either way, you each get the other&apos;s name, mobile and email. What happens next is up to the two of you. Your matches also stay on your My Match History page
          for 6 months.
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
      <PageHero
        eyebrow="What to expect"
        title="How speed dating works at FastMatch"
        lead="You sit down with one person, talk for five minutes, then meet the next. Here's what happens, step by step."
        photo={{
          src: '/photos/hero-speed-dating-row.jpg',
          alt: 'A man and a woman smiling at each other across a candlelit bar table, with more pairs talking in a row behind them',
          focus: 'object-[50%_30%]',
        }}
      />

      <section aria-label="Step by step" className="bg-mist py-section">
        <Container className="flex flex-col items-start gap-8">
          <ol className="flex w-full flex-col gap-4 md:gap-5">
            {STEPS.map(({ icon, title, body }, i) => (
              <li key={icon} className="flex flex-col gap-x-[clamp(32px,4vw,64px)] gap-y-4 rounded-panel border border-line bg-white bg-glow-step p-[clamp(24px,3vw,40px)] shadow-card lg:flex-row">
                <div className="flex min-w-0 items-center gap-4 max-[359px]:gap-3 lg:flex-[1_1_0] lg:self-start">
                  <span aria-hidden="true" className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-lime text-plum max-[359px]:h-11 max-[359px]:w-11 md:h-16 md:w-16"><Icon name={icon} size={30} /></span>
                  <h2 className="min-w-0 text-balance text-step text-ink md:text-[26px]"><span className="text-violet">{i + 1}.</span> {title}</h2>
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
