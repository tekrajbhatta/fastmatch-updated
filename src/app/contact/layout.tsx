import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seoMetadata';

// What Google and shared links show (the page itself is a client component):
// edited in /admin/seo.
export const generateMetadata = (): Promise<Metadata> => pageMetadata('contact');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
