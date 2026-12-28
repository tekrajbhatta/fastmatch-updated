import type { Metadata } from 'next';
import { sendOnIfLoggedIn } from '@/lib/alreadyLoggedIn';

// The browser tab's title and Google's wording for this page (the page itself is a client component).
export const metadata: Metadata = {
  // absolute: it already says "FastMatch".
  title: { absolute: 'Sign Up Free | FastMatch Speed Dating Sydney' },
  description: 'Create your free FastMatch profile, then book speed dating events in Sydney for your age group. No subscription: you only pay for the events you book.',
};

// Already logged in: on to My account (or where ?next= says) instead of the form.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await sendOnIfLoggedIn();
  return children;
}
