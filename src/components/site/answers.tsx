import type { ReactNode } from 'react';
import Link from 'next/link';
import { linkClass } from '@/components/site/button';

/**
 * Common questions and their answers. How speed dating works has them all;
 * the homepage, Contact and Over 40s & 50s show some of them, always in the
 * same words.
 *
 * Some name facts that can change: the price, the refund rules (the Terms say
 * the same: change them together) and the $10 off for friends.
 */
export const ANSWERS = {
  alone: {
    question: 'Can I come on my own?',
    answer: 'Most people come on their own because that gives them a chance to mingle with everyone after the event. However, feel free to bring a friend if that makes you more comfortable, and you can both participate in the event and then meet everyone afterwards.',
  },
  nervous: {
    question: "I'm nervous. Is that normal?",
    answer: "Very. Each conversation is only five minutes, so if one doesn't flow, the next person is moments away. There'll be other first-timers there too.",
  },
  wear: {
    question: 'What should I wear?',
    answer: "It's entirely up to you. Smart casual is always a safe bet.",
  },
  prepare: {
    question: 'Do I need to prepare questions?',
    answer: 'No. Just be yourself. If it helps, think of one or two things you enjoy talking about.',
  },
  friends: {
    question: 'Can I bring a friend?',
    answer: "Yes. At some events you can add friends to your booking and get $10 off for each one, up to five women and five men. Each friend must be in the event's age range. At other events, your friend can book their own place.",
  },
  whichEvents: {
    question: 'Which events can I book?',
    answer: "Any event that includes your age. You need to be 18 or over. The age range is on every event's page.",
  },
  evenNumbers: {
    question: 'Will there be the same number of women and men?',
    answer: "Every event has the same number of places for women and men. Now and then someone can't make it on the day, so the numbers can be slightly different.",
  },
  accessible: {
    question: 'Are the venues accessible?',
    answer: (
      <>
        It depends on the venue, and some of our rooms are upstairs. If you&apos;d like to avoid stairs, <Link href="/contact" className={linkClass}>contact us</Link> before
        you book and we&apos;ll tell you what to expect.
      </>
    ),
  },
  cost: {
    question: 'How much does it cost?',
    answer: "Most events are $49, including GST, and the price is on every event's page. It's free to join FastMatch, and there's no subscription.",
  },
  drink: {
    question: 'Is a drink included?',
    answer: 'At some events. When it is, the price says so, for example "$49 inc one drink".',
  },
  cancel: {
    question: 'Can I cancel or change my booking?',
    answer: (
      <>
        Yes. Email us at least 7 days before the event and we&apos;ll refund your ticket, less a $5 administration fee.
        After that, you can ask to move to another event, up to 48 hours before the start. Later than that, or if you
        don&apos;t come, there are no refunds or transfers. See our <Link href="/terms" className={linkClass}>Terms &amp; Conditions</Link>.
      </>
    ),
  },
  // Never promises a refund for an event that moves (Gil, 28 Dec).
  weCancel: {
    question: 'What if you cancel or move an event?',
    answer: "We'll email you. If we cancel, your card payment is refunded in full, automatically. It can take 5 to 10 business days to show.",
  },
  choices: {
    question: 'Who can see my choices?',
    answer: "Other guests can't. Someone only finds out that you chose Date or Friend if they chose you too. Our own staff can see choices, so they can run the event and help you if something goes wrong.",
  },
  matches: {
    question: 'When do I get my matches?',
    answer: "By email after midnight on the night of the event. They're also on your My Match History page.",
  },
  matchesSee: {
    question: 'What do my matches see?',
    answer: 'Your name, mobile and email, and you see theirs. Nobody else at the event gets your details.',
  },
  noMatch: {
    question: "What if I don't match with anyone?",
    answer: "It happens, and it says nothing about you. We'll still email you your result, and a different group on another night can go very differently.",
  },
  app: {
    question: 'Do I need to download an app?',
    answer: "No. Everything opens in your phone's web browser. Just bring a charged phone.",
  },
  photos: {
    question: 'Will there be photos?',
    answer: "Sometimes we take photos or video at our events and use them to promote FastMatch. If you'd rather not be in them, just tell the photographer on the night.",
  },
} satisfies Record<string, { question: string; answer: ReactNode }>;
