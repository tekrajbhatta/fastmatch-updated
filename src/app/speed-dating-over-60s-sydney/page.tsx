import type { Metadata } from 'next';
import AgePage, { EventNews } from '@/components/site/AgePage';
import { ANSWERS } from '@/components/site/answers';
import { seoMetadata } from '@/lib/seoMetadata';

// For people of 60 and over. Some events stop partway through the 60s, so it
// says to check. There's no photo yet with guests of that age.
export const generateMetadata = (): Metadata => seoMetadata({
  metaTitle: 'Speed Dating for Over 60s in Sydney | FastMatch',
  metaDescription: 'Speed dating in Sydney for singles in their 60s. A relaxed evening at a real venue, talking with one person at a time. See dates and book online.',
  keywords: '',
}, '/speed-dating-over-60s-sydney');

export default function Over60sPage() {
  return (
    <AgePage
      from={60}
      lead="Good company matters at any age. Spend a relaxed evening meeting single people face to face, and choose who you'd like to see again."
      photo={{
        src: '/photos/night-two-pairs-candlelight.jpg', focus: 'object-[50%_40%]',
        alt: 'Two pairs talking beside a long table lit by candles',
      }}
      points={{
        title: 'What makes it comfortable',
        items: [
          { icon: 'timer', title: 'One person at a time', body: 'You talk with one person for five minutes, then move on to the next. Our host explains how it works before you start.' },
          { icon: 'phone', title: 'A phone is all you need', body: "You scan a code at the venue and tap your choices. There's no app to download, and our host can help if you get stuck." },
          { icon: 'smile', title: 'Friendship counts', body: 'Not everyone is looking for romance. Choose Friend for anyone whose company you enjoyed.' },
          { icon: 'pin', title: 'Real venues', body: "We meet at a bar or a pub, and the address is on every event's page." },
        ],
      }}
      advice={{
        title: 'Which events can I book in my 60s?',
        text: (
          <>
            <p>Every event has an age range, and it can stop partway through your 60s. It&apos;s on the event&apos;s card, so check that it includes your age before you book.</p>
            <EventNews />
          </>
        ),
      }}
      questions={[ANSWERS.accessible, ANSWERS.alone, ANSWERS.matchesSee]}
    />
  );
}
