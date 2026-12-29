import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Spinner } from '@/components/Spinner';

/** Where a page's "← Back to …" link goes, and what it says. */
export interface BackTo { href: string; label: ReactNode }

/**
 * "← Back to …" — to the page this one sits under. As tall as a finger needs
 * (most visitors are on phones), without taking more room on the page.
 */
export function BackLink({ href, label, className = '' }: BackTo & { className?: string }) {
  return (
    <Link
      href={href}
      className={`-my-2.5 inline-flex min-h-[44px] items-center gap-2 self-start rounded-md text-base font-bold leading-[1.2] text-violet underline-offset-4 hover:underline focus-ring ${className}`}
    >
      <Icon name="arrow-left" size={18} strokeWidth={2.2} />
      {label}
    </Link>
  );
}

// Page scaffolding for the member-facing site. Every member page is full
// width (SiteChrome gives it a bare <main>) and lays itself out with these.
//
// Sizes use clamp(min, N·vw, max) so type and spacing scale smoothly between
// the 390px phone and 1440px desktop designs rather than jumping at breakpoints.

/** The site's content width: 1280px at most, inside 20–80px gutters. */
export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1440px] px-[clamp(20px,5.5vw,80px)] ${className}`}>{children}</div>;
}

/** The small violet words in capitals above a heading. */
export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-base font-extrabold uppercase leading-tight tracking-[0.07em] text-violet ${className}`}>{children}</p>;
}

/**
 * What a page opens with (Upcoming Events, an event's page, …), over a soft
 * lilac glow: optional small words above, the page's <h1>, a lead line.
 * `aside` sits at the right of the words (My Match History's counts), and so
 * does `photo`; each goes under them where there isn't room for both.
 * `children` come below, as wide as the page (the booked-in tickets).
 */
export function PageHero({
  eyebrow, title, lead, wideLead = false, aside, children, back, photo,
}: {
  /** "← Back to …" above the title. */
  back?: BackTo;
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  /** A longer lead gets longer lines. */
  wideLead?: boolean;
  aside?: ReactNode;
  children?: ReactNode;
  /** `focus` is an object-position class. */
  photo?: { src: string; alt: string; focus?: string };
}) {
  return (
    <section className="bg-white bg-glow">
      <Container className="flex flex-col gap-7 py-[clamp(36px,4.4vw,64px)] md:gap-9">
        <div className={photo ? 'flex flex-col gap-7 lg:flex-row lg:items-center lg:gap-[clamp(32px,4.5vw,72px)]' : 'flex flex-wrap items-end justify-between gap-x-12 gap-y-6'}>
          <div className={`flex min-w-0 flex-col gap-3.5 ${photo ? 'lg:flex-[1.3_1_0]' : aside ? 'flex-[1_1_560px] max-md:basis-full' : ''}`}>
            {back && <BackLink {...back} />}
            {eyebrow && <Eyebrow className="break-words">{eyebrow}</Eyebrow>}
            <h1 className="text-h1 text-balance text-ink">{title}</h1>
            {lead && <p className={`${wideLead ? 'max-w-[38em]' : 'max-w-[28em]'} text-intro text-ink-soft`}>{lead}</p>}
          </div>
          {aside}
          {photo && (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-hero bg-plum md:max-lg:aspect-[2/1] lg:aspect-[4/3] lg:flex-[1_1_0]">
              <Image src={photo.src} alt={photo.alt} fill priority sizes="(min-width: 1440px) 525px, (min-width: 1024px) 37vw, 89vw" className={`object-cover ${photo.focus ?? ''}`} />
            </div>
          )}
        </div>
        {children}
      </Container>
    </section>
  );
}

/**
 * Two columns, as on Log in / Contact us / Sign up: the page title at the
 * left, the form's white panel at the right. They stack (title first) once
 * there isn't room for both, under about 1080px. Beside a form, `photo` fills the
 * room left under the title; it isn't shown (or loaded) once they stack.
 */
export function SplitLayout({
  title, lead, intro, children, stickyIntro = false, fillIntro = false, back, eyebrow, photo, largeTitle = false, glow = true,
}: {
  /** "← Back to …" above the title. */
  back?: BackTo;
  title: ReactNode;
  lead?: ReactNode;
  /** Anything else for the title's side, under the lead. */
  intro?: ReactNode;
  /** The form side. */
  children: ReactNode;
  /** Keep the title in view beside a long form. */
  stickyIntro?: boolean;
  /** The title's side is as tall as the form's (My account: `intro` is a card that fills it). */
  fillIntro?: boolean;
  /** The small words above the title. */
  eyebrow?: ReactNode;
  /** `children` lie over its lower edge. `focus` is an object-position class. `low`: it may be lower, where there's more above it. */
  photo?: { src: string; alt: string; focus?: string; low?: boolean; children?: ReactNode };
  /** The title in the larger size (Contact). */
  largeTitle?: boolean;
  /** The soft light in the top corner. */
  glow?: boolean;
}) {
  return (
    <div className={`flex-1 bg-mist ${glow ? 'bg-glow-form' : ''}`}>
      <Container className="flex flex-wrap gap-x-[clamp(32px,5vw,72px)] gap-y-8 py-[clamp(36px,5vw,72px)]">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col">
          <div className={`flex flex-col gap-5 ${photo || fillIntro ? 'flex-1' : ''} ${stickyIntro ? 'sticky top-[calc(var(--header-h)+40px)]' : ''}`}>
            {back && <BackLink {...back} />}
            {eyebrow && <Eyebrow className="break-words">{eyebrow}</Eyebrow>}
            <h1 className={`${largeTitle ? 'text-h1-lg' : 'text-h1'} text-balance break-words text-ink`}>{title}</h1>
            {lead && <p className="max-w-[28em] text-intro text-ink-soft">{lead}</p>}
            {intro}
            {photo && (
              <div className={`relative mt-2 hidden flex-auto overflow-hidden rounded-panel bg-plum min-[1090px]:block ${photo.low ? 'min-h-[210px]' : 'min-h-[300px]'}`}>
                <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1440px) 595px, 42vw" className={`object-cover ${photo.focus ?? ''}`} />
                {photo.children}
              </div>
            )}
          </div>
        </div>
        <div className="flex min-w-0 flex-[1_1_460px] flex-col">{children}</div>
      </Container>
    </div>
  );
}

/** The white panel a form sits in, on the right of a SplitLayout. */
export function FormCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex w-full flex-col gap-[22px] rounded-panel border border-line bg-white p-[clamp(24px,3vw,40px)] shadow-card ${className}`}>
      {children}
    </div>
  );
}

/** One of a member's details, in a <dl className="divide-y divide-line">: "Mobile", and their number at the right. */
export function DetailRow({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 leading-[1.45]">
      <dt className="flex-none text-ink-soft">{label}</dt>
      <dd className="min-w-0 break-words text-right font-bold text-ink">{value}</dd>
    </div>
  );
}

/** What a form's panel is called, and a word about filling it in. */
export function FormTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
      <h2 className="text-panel text-ink">{children}</h2>
      {note && <p className="text-base leading-[1.3] text-ink-soft">{note}</p>}
    </div>
  );
}

/** The logo's two letters, above a message. The file has room above and below them: the margins take that back. */
const Letters = ({ large = false }: { large?: boolean }) => {
  const size = large ? 90 : 78;
  return <Image src="/brand/fastmatch-icon.svg" alt="" width={size} height={size} className={large ? '-my-3.5' : '-my-3'} />;
};

/** In a form's place once it's sent: the logo's letters, what was done, and what comes next. */
export function SentCard({ title, id, children }: { title: ReactNode; id?: string; children?: ReactNode }) {
  return (
    <FormCard className="flex-1 justify-center">
      <div id={id} role="status" className="flex flex-col items-start gap-4 text-[17px] leading-[1.55] text-ink-soft">
        <Letters />
        <h2 className="text-panel text-balance text-ink">{title}</h2>
        {children}
      </div>
    </FormCard>
  );
}

/**
 * One short message in the middle of a page of its own: page not found, staff
 * only, a session that has ended. A title, a line about it and one button.
 * `inside` a page that has its own edges and background already (the admin's).
 */
export function MessagePage({ children, inside = false }: { children: ReactNode; inside?: boolean }) {
  return (
    <div className={`flex flex-1 items-start justify-center ${inside ? '' : 'bg-mist bg-glow-form px-5 py-[clamp(36px,5vw,72px)]'}`}>
      <FormCard className="max-w-[520px] text-center">{children}</FormCard>
    </div>
  );
}

/**
 * MessagePage with the logo's letters, for the end of something: an email confirmed, a
 * booking confirmed, a link that didn't work. `title` and `text` say what
 * happened (read out at once when it's a `problem`); `text` is a sentence or
 * two, or several <p>. `children` is the one button, with a smaller link under
 * it at most. `busy`: still being checked, so a spinner in the letters' place.
 */
export function DonePage({ title, text, problem = false, busy = false, inside, children }: {
  title: ReactNode; text?: ReactNode; problem?: boolean; busy?: boolean; inside?: boolean; children?: ReactNode;
}) {
  return (
    <MessagePage inside={inside}>
      <div role={problem ? 'alert' : 'status'} className="flex flex-col items-center gap-4">
        {busy ? <Spinner className="h-[54px] w-[54px] text-violet" /> : <Letters />}
        <h1 className="text-panel text-balance text-ink [overflow-wrap:anywhere]">{title}</h1>
        {text && <div className="space-y-3 text-balance text-[17px] leading-[1.55] text-ink-soft">{text}</div>}
      </div>
      {children}
    </MessagePage>
  );
}

/** A plain content card. */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-card border border-line bg-white p-[clamp(20px,1.8vw,26px)] shadow-card ${className}`}>{children}</div>;
}

/** In place of a list with nothing in it: what that means, and what to do next. */
export function NothingHere({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card border-[1.5px] border-dashed border-field bg-white px-6 py-14 text-center">
      <Letters large />
      <p className="text-balance text-[30px] font-extrabold leading-[1.1] tracking-[-0.012em] text-ink">{title}</p>
      {children && <p className="max-w-[34em] text-balance text-base leading-normal text-ink-soft">{children}</p>}
      {action}
    </div>
  );
}

/** "Loading…" and similar one-liners while data arrives, inside a card or list. */
export function LoadingNote({ children = 'Loading…', className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <p role="status" className={`flex items-center gap-2.5 text-base text-ink-soft ${className}`}>
      <Spinner className="h-5 w-5 text-violet" />
      <span>{children}</span>
    </p>
  );
}

/**
 * A page's main content while it loads: a larger spinner, centred, with room
 * around it so the footer doesn't jump up and back down.
 */
export function PageLoader({ children = 'Loading…', className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <div role="status" className={`flex min-h-[40vh] flex-col items-center justify-center gap-4 py-16 text-center ${className}`}>
      <Spinner className="h-10 w-10 text-violet" />
      <p className="text-base font-semibold text-ink-soft">{children}</p>
    </div>
  );
}

/** Section heading inside a page body (e.g. "Looking at events in Sydney"). */
export function SectionTitle({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return <h2 id={id} className={`text-h2 text-balance text-ink ${className}`}>{children}</h2>;
}

/**
 * The white bar at the bottom of the screen all the way down a page, and
 * above the footer at its end: what it's for at the left, "Book a seat" at
 * the right. data-bottom-bar keeps it off whatever is jumped to (globals.css).
 */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div data-bottom-bar className="sticky bottom-0 z-[5] border-t border-line bg-white shadow-[0_-10px_30px_rgba(62,10,99,0.12)] print:hidden">
      <Container className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2.5 py-3 max-md:px-4 md:gap-x-4">{children}</Container>
    </div>
  );
}
