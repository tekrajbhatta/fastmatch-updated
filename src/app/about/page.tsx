import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { linkClass } from '@/components/site/button';
import { Container, PageHero, SectionTitle } from '@/components/site/layout';
import { seoMetadata } from '@/lib/seoMetadata';

// The story is Gil's, from the old site's own pages and its booking records
// (28 December 2026). Nothing here is a guess: check a new line with Gil, and
// leave his quote's words alone ("..." marks what's left out).
export const generateMetadata = (): Metadata => seoMetadata({
  metaTitle: 'About FastMatch | Sydney Speed Dating, Established 1999',
  metaDescription: "FastMatch started in 1999 to help singles meet face to face. Read our story, how our Sydney speed dating events run and who's behind them.",
  keywords: '',
}, '/about');

const HOW_WE_RUN = [
  'Every event has a set age group.',
  'There are the same number of places for women and men.',
  'Members confirm their email and mobile before they can book.',
  'Your choices stay private unless you match.',
  'If we cancel an event, you get a full refund.',
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="Our story"
        title="About FastMatch"
        lead="FastMatch started in 1999 with a simple idea: put single people in the same room, give them a few minutes each, and let them decide for themselves."
      />

      <section aria-label="Our story, and how we run our events" className="pb-section pt-[clamp(8px,1.5vw,24px)]">
        <Container className="flex flex-col gap-x-[clamp(40px,6vw,96px)] gap-y-10 lg:flex-row lg:items-start">
          <div className="flex min-w-0 max-w-[760px] flex-col gap-[18px] text-[17px] leading-[1.65] text-ink-soft lg:flex-[1.25_1_0]">
            <p>We went on to run hundreds of speed dating events around Australia, more than 200 of them in Sydney, with paper match cards and a bell.</p>
            <p>
              Then dating apps arrived, and we took a break. But people kept asking us to bring FastMatch back, because a profile can&apos;t tell you whether you&apos;ll get
              along with someone. So we have.
            </p>
            <p>The idea hasn&apos;t changed. The paper cards have: now you check in, make your choices and get your matches on your phone.</p>
          </div>
          <div className="flex min-w-0 flex-col gap-5 rounded-panel bg-lilac p-[clamp(24px,3vw,40px)] lg:flex-[1_1_0]">
            <h2 className="text-panel text-balance text-ink">How we run our events</h2>
            <ul className="flex flex-col gap-3.5">
              {HOW_WE_RUN.map((point) => (
                <li key={point} className="flex items-start gap-3 font-semibold leading-normal text-ink">
                  <span aria-hidden="true" className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-lime text-plum"><Icon name="check" size={14} strokeWidth={2.6} /></span>
                  <span className="min-w-0">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section aria-labelledby="gil-title" className="bg-mist py-section">
        <Container className="flex flex-col gap-7">
          <SectionTitle id="gil-title">Who&apos;s behind FastMatch</SectionTitle>
          <figure className="flex max-w-[960px] flex-col items-start gap-x-9 gap-y-6 rounded-panel border border-line bg-white p-[clamp(24px,3vw,40px)] shadow-card md:flex-row">
            {/* Small on purpose: the photo is 344 px wide. */}
            <Image src="/photos/gil-avenaim.jpg" alt="Gil Avenaim" width={344} height={386} sizes="170px" className="w-[170px] flex-none rounded-photo" />
            <div className="flex min-w-0 flex-col gap-4">
              <figcaption>
                <span className="block text-step text-ink">Gil Avenaim</span>
                <span className="mt-1 block font-semibold leading-[1.4] text-ink-soft">Founder of FastMatch</span>
              </figcaption>
              <blockquote className="flex flex-col gap-3 text-[19px] leading-[1.55] text-ink">
                <p>
                  “We&apos;ve seen singles celebrate weddings, have children, kick start relationships, travel together, build friendships, but most importantly, we&apos;ve been
                  involved in creating a community of outgoing, energetic singles who just love to go out, eat, drink, dance and of course, talk!
                </p>
                <p>For me personally, it&apos;s been a hugely rewarding experience...”</p>
              </blockquote>
              <p className="leading-[1.55] text-ink-soft">From Gil&apos;s letter on our earlier website.</p>
            </div>
          </figure>
        </Container>
      </section>

      <section aria-labelledby="talk-title" className="py-section">
        <Container className="flex flex-col gap-x-[clamp(40px,6vw,96px)] gap-y-5 lg:flex-row lg:items-start">
          <SectionTitle id="talk-title" className="lg:flex-[1_1_0]">Talk to us</SectionTitle>
          <p className="min-w-0 text-[17px] leading-[1.65] text-ink-soft lg:flex-[2_1_0]">
            Have a question, an idea or a FastMatch story to share? Email <a href="mailto:gil@fastmatch.com.au" className={linkClass}>gil@fastmatch.com.au</a> or{' '}
            <Link href="/contact" className={linkClass}>send us a message</Link>.
          </p>
        </Container>
      </section>
    </>
  );
}
