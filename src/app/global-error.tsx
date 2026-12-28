'use client';

import Image from 'next/image';
import ErrorPage from '@/components/site/ErrorPage';
import { Container } from '@/components/site/layout';
import { jakarta } from './font';
import './globals.css';

/**
 * The error page for when the root layout itself breaks, such as
 * the header not being able to read who's logged in: Next then puts this in
 * place of the whole document. So there's no menu here, only the logo.
 */
export default function GlobalError() {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="flex flex-col bg-white font-sans">
        <title>Something went wrong | FastMatch</title>
        <header className="border-b border-line">
          <Container className="flex h-[78px] items-center">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" aria-label="FastMatch: home page" className="flex min-h-[44px] items-center rounded-md focus-ring">
              <Image src="/brand/fastmatch-logo.svg" alt="" width={532} height={153} priority className="mt-1 h-auto w-[min(191.5px,calc(44.2vw-1px))]" />
            </a>
          </Container>
        </header>
        <main className="flex flex-1 flex-col"><ErrorPage /></main>
      </body>
    </html>
  );
}
