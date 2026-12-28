import type { ReactNode } from 'react';
import { Container, PageHero, SectionTitle } from '@/components/site/layout';

/**
 * A page of long text (Terms, Privacy): its title over the soft light, then
 * one column no wider than is easy to read. Made of the pieces below.
 */
export function TextPage({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <>
      <PageHero title={title} />
      <Container className="pb-section pt-[clamp(8px,1.5vw,24px)]">
        <div className="flex max-w-[760px] flex-col gap-[18px] text-[17px] leading-[1.65] text-ink-soft">{children}</div>
      </Container>
    </>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <SectionTitle className="pt-[clamp(24px,3vw,40px)]">{children}</SectionTitle>;
}

export function P({ children }: { children: ReactNode }) {
  return <p>{children}</p>;
}

/** Bullet points. A <b> in one stands out in the darker ink. */
export function Ul({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-3 pl-6 marker:text-violet [&_b]:font-bold [&_b]:text-ink">{children}</ul>;
}
