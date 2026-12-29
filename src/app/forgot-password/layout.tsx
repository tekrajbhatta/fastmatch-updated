import type { Metadata } from 'next';
import { pageTitle } from '@/lib/pageTitles';

// The browser tab's title for this page (the page itself is a client component). Not for search results.
export const metadata: Metadata = { title: pageTitle('Forgot password'), robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
