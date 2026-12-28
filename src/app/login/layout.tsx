import type { Metadata } from 'next';
import { pageTitle } from '@/lib/pageTitles';
import { sendOnIfLoggedIn } from '@/lib/alreadyLoggedIn';

// The browser tab's title and Google's description for this page (the page itself is a client component).
export const metadata: Metadata = {
  title: pageTitle('Log in'),
  description: 'Log in to your FastMatch account to book a speed dating event in Sydney, see your bookings and check your matches.',
};

// Already logged in: on to My account (or where ?next= says) instead of the form.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await sendOnIfLoggedIn();
  return children;
}
