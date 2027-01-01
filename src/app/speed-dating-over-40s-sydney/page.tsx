import type { Metadata } from 'next';
import AgePage from '@/components/site/AgePage';
import { ANSWERS } from '@/components/site/answers';
import { seoMetadata } from '@/lib/seoMetadata';

// For people in their 40s. Until January 2027 it was for the 50s too, which
// have a page of their own now.
export const generateMetadata = (): Metadata => seoMetadata({
  metaTitle: 'Speed Dating for Over 40s in Sydney | FastMatch',
  metaDescription: 'Speed dating in Sydney for singles in their 40s. See upcoming events by age group, date and venue, then book your place online.',
  keywords: '',
}, '/speed-dating-over-40s-sydney');

export default function Over40sPage() {
  return (
    <AgePage
      from={40}
      lead={<>Meeting someone new after 40 shouldn&apos;t mean learning another app. Our events put you face to face with single people around your age, one five-minute conversation at&nbsp;a&nbsp;time.</>}
      photo={{
        src: '/photos/event-pairs-numbered-tables.jpg', focus: 'object-[50%_30%]',
        alt: 'A woman and a man talking at table 20, with more pairs at numbered tables behind them',
      }}
      points={{
        title: 'What makes it easier',
        photo: { src: '/photos/event-pair-red-candle.jpg', focus: 'object-[35%_20%]', alt: 'A man in a denim shirt and a blonde woman leaning towards each other over drinks and a candle' },
        items: [
          { icon: 'users', title: 'You know the age group before you book', body: "Every event has an age range, and it's on the event's page." },
          { icon: 'chat', title: 'No profile to write', body: 'There are no photos to choose and nothing to swipe. You meet the person, not the profile.' },
          { icon: 'smile', title: 'Friends count too', body: "Choose Friend for anyone whose company you enjoyed. If they chose you too, you'll each get the other's details." },
          { icon: 'lock', title: 'Choose your matches privately', body: 'After every five-minute conversation, make your choice on your phone. No one except you sees the result of the matches.' },
        ],
      }}
      // Gil's words (1 January 2027).
      advice={{
        title: "Haven't been on a first date in years?",
        text: (
          <>
            <p>
              You don&apos;t need to be nervous, and you don&apos;t need to prepare any questions. Just be yourself&hellip; It&apos;s only five minutes&hellip; Ask them a question,
              they will ask you one, and then your five minutes is almost up.
            </p>
            <p>
              <strong className="text-ink">HINT</strong> - try and choose as many people as you can when you are making your match choices, because that results in you expanding your
              circle of friends and increases your chances of meeting someone special.
            </p>
          </>
        ),
      }}
      questions={[
        { question: 'Do I need to be good with phones?', answer: 'No. You scan a code at the venue and tap Date, Friend or Not interested. If you get stuck, ask our host.' },
        ANSWERS.alone,
      ]}
    />
  );
}
