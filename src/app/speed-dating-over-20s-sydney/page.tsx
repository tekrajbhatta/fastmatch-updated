import type { Metadata } from 'next';
import AgePage, { EventNews } from '@/components/site/AgePage';
import { ANSWERS } from '@/components/site/answers';
import { seoMetadata } from '@/lib/seoMetadata';

// For people in their 20s. Few events start that young, so it also says which ones they can book.
export const generateMetadata = (): Metadata => seoMetadata({
  metaTitle: 'Speed Dating for Over 20s in Sydney | FastMatch',
  metaDescription: 'Speed dating in Sydney for singles in their 20s. Meet people in person, five minutes at a time. See the dates, ages, venues and prices, and book online.',
  keywords: '',
}, '/speed-dating-over-20s-sydney');

export default function Over20sPage() {
  return (
    <AgePage
      from={20}
      lead="Swap an evening of swiping for real conversations. You meet people one at a time, for five minutes each, and choose who you'd like to talk to again."
      photo={{
        src: '/photos/event-pair-blue-tie.jpg', focus: 'object-[50%_30%]',
        alt: 'A man in a blue tie and a blonde woman smiling at each other across a table, with more pairs talking behind them',
      }}
      points={{
        title: "How it's different from the apps",
        photo: { src: '/photos/p4_pink_shirt.jpg', focus: 'object-[65%_40%]', alt: 'A woman in a pink top smiling at the man across the table' },
        items: [
          { icon: 'chat', title: 'You talk first', body: 'No messages that go nowhere. You sit down with someone and start with a real conversation.' },
          { icon: 'image', title: 'No photos, no bio', body: "There's nothing to upload and no profile to write. People meet you, not a picture of you." },
          { icon: 'users', title: 'Your friends can come too', body: 'A friend can book the same event, as long as it includes their age. At some events you can add them to your own booking.' },
          { icon: 'lock', title: 'Private choices', body: 'Choose Date, Friend or Not interested on your phone. Someone only finds out you chose Date or Friend if they chose you too.' },
        ],
      }}
      advice={{
        title: 'Which events can I book in my 20s?',
        text: (
          <>
            <p>Every event has an age range. It&apos;s on the event&apos;s card and on its page. You can book any event that includes your age, as long as you&apos;re 18 or over.</p>
            <EventNews />
          </>
        ),
      }}
      questions={[ANSWERS.wear, ANSWERS.nervous, ANSWERS.cost]}
    />
  );
}
