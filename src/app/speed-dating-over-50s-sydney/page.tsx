import type { Metadata } from 'next';
import AgePage from '@/components/site/AgePage';
import { ANSWERS } from '@/components/site/answers';
import { seoMetadata } from '@/lib/seoMetadata';

// For people in their 50s.
export const generateMetadata = (): Metadata => seoMetadata({
  metaTitle: 'Speed Dating for Over 50s in Sydney | FastMatch',
  metaDescription: 'Speed dating in Sydney for singles in their 50s. Meet people around your age over a drink, one conversation at a time. See dates and book online.',
  keywords: '',
}, '/speed-dating-over-50s-sydney');

export default function Over50sPage() {
  return (
    <AgePage
      from={50}
      lead="By now you know what makes you laugh and who you enjoy spending time with. Sit down with someone new for five minutes, and see how the conversation goes."
      photo={{
        src: '/photos/event-pair-marble-table.jpg', focus: 'object-[50%_35%]',
        alt: 'A blonde woman and a man with short grey hair smiling at each other across a marble table, with wine and score cards on it',
      }}
      points={{
        title: 'What to expect',
        items: [
          { icon: 'users', title: 'People around your age', body: 'Every event has an age range, and you can only book one that includes your age. The same goes for everyone else there.' },
          { icon: 'chat', title: 'No walking up to strangers', body: "Each round seats you with someone new, so you don't have to look around for someone to talk to." },
          { icon: 'smile', title: 'A friend is a good result too', body: "Choose Date or Friend for anyone you'd like to see again. If they chose you too, you'll each get the other's details." },
          { icon: 'lock', title: 'Your details stay private', body: 'Your name, mobile and email only go to the people you match with.' },
        ],
      }}
      advice={{
        title: 'Not sure what to say?',
        text: (
          <>
            <p>Talk about what you&apos;d tell a friend: a trip you loved, the last thing that made you laugh, or what a good Sunday looks like. Then ask them the same.</p>
            <p>Five minutes goes quickly, and you don&apos;t need to prepare anything.</p>
          </>
        ),
      }}
      questions={[ANSWERS.choices, ANSWERS.drink, ANSWERS.cancel]}
    />
  );
}
