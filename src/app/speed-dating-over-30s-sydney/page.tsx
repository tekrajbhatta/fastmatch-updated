import type { Metadata } from 'next';
import AgePage from '@/components/site/AgePage';
import { ANSWERS } from '@/components/site/answers';
import { seoMetadata } from '@/lib/seoMetadata';

// For people in their 30s.
export const generateMetadata = (): Metadata => seoMetadata({
  metaTitle: 'Speed Dating for Over 30s in Sydney | FastMatch',
  metaDescription: 'Speed dating in Sydney for singles in their 30s. One evening, five minutes with each person, and your matches by email. See dates and book online.',
  keywords: '',
}, '/speed-dating-over-30s-sydney');

export default function Over30sPage() {
  return (
    <AgePage
      from={30}
      lead="Between work, friends and everything else, it's hard to find time to meet someone new. Our events fit it into one evening, face to face, with people around your age."
      photo={{
        src: '/photos/event-pairs-at-tables.jpg', focus: 'object-[45%_30%]',
        alt: 'A woman and a man laughing across a table over a glass of wine and a beer, with more pairs talking behind them',
      }}
      points={{
        title: 'Why it fits a busy week',
        photo: { src: '/photos/event-pairs-long-table.jpg', focus: 'object-[50%_30%]', alt: 'Men and women talking across a long table in front of a red wall' },
        items: [
          { icon: 'calendar', title: "It's one evening", body: 'You book and turn up. We look after the rest: the venue, the tables and who you meet next.' },
          { icon: 'timer', title: 'Five minutes each', body: "If the conversation flows, choose Date or Friend. If it doesn't, the next person is moments away." },
          { icon: 'mail', title: 'Your matches come to you', body: "We email them after midnight. If it's mutual, you each get the other's name, mobile and email." },
          { icon: 'tag', title: 'No subscription', body: "It's free to join, and you only pay for the events you book." },
        ],
      }}
      advice={{
        title: 'Ask what matters to you',
        text: (
          <>
            <p>Five minutes is enough for a good question or two. Skip what they do for work. Ask what they&apos;d do with a free Saturday, where they&apos;d travel next, or what they&apos;re hoping to find.</p>
            <p>You&apos;ll soon know if you&apos;d like to talk for longer.</p>
          </>
        ),
      }}
      questions={[ANSWERS.evenNumbers, ANSWERS.matches, ANSWERS.noMatch]}
    />
  );
}
