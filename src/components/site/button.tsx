import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';
import { Icon } from '@/components/Icon';
import { Spinner } from '@/components/Spinner';

// Buttons for the whole site. Admin's own <Button> (components/ui.tsx) is
// drawn with buttonClass too.
//
// Always pill shaped, with no shadow. Primary (red) is the one main action of
// a page, form, card, tab or pop-up; on plum (`onDark`) it's a little
// brighter. `helper` (violet) is for what helps and must not compete with it:
// filters, a report, a test send, opening something in a list. Secondary is
// the ink outline, `light` the white outline used on plum. Removing or
// cancelling something is rust, never red: `danger` is the outline, and
// `dangerSolid` only the last button of a pop-up that asks about it.
//
// One that can't be used now has a dashed edge and no fill (the `off:`
// variant, tailwind.config.ts). One that's busy keeps its colour and shows a
// spinner.

export type ButtonVariant = 'primary' | 'helper' | 'secondary' | 'light' | 'danger' | 'dangerSolid';
export type ButtonSize = 'hero' | 'form' | 'section' | 'card' | 'sm';

interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Full width. */
  block?: boolean;
  /** Sitting on a plum panel. */
  onDark?: boolean;
  /** A label too long for one line on a phone may go onto two. */
  wrap?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-cta text-white hover:bg-cta-hover active:bg-cta-press',
  helper: 'bg-violet text-white hover:bg-violet-hover active:bg-violet-press',
  secondary: 'border-[1.5px] border-ink text-ink hover:bg-lilac',
  light: 'border-[1.5px] border-white text-white hover:bg-white/[.12]',
  danger: 'border-[1.5px] border-error text-error hover:bg-error-soft',
  dangerSolid: 'border-[1.5px] border-error bg-error text-white hover:border-error-hover hover:bg-error-hover',
};
const PRIMARY_ON_DARK = 'bg-cta-on-plum text-white hover:bg-cta-hover active:bg-cta-press';

const SIZES: Record<ButtonSize, string> = {
  hero: 'min-h-[58px] px-[30px] text-[17.5px]',
  form: 'min-h-[56px] px-[26px] text-[17px]',
  section: 'min-h-[52px] px-[26px] text-[16.5px]',
  // On an event card, and everywhere in admin.
  card: 'min-h-[48px] px-5 text-base',
  // In a table row.
  sm: 'min-h-[44px] px-[18px] text-base',
};
// An outline button is a little narrower than the filled one it sits beside.
const OUTLINE_SIZES: Partial<Record<ButtonSize, string>> = {
  hero: 'min-h-[58px] px-6 text-[16.5px]',
  section: 'min-h-[52px] px-6 text-[16.5px]',
};

export function buttonClass({ variant = 'primary', size = 'form', block = false, onDark = false, wrap = false }: ButtonStyle = {}) {
  return [
    'inline-flex items-center justify-center gap-2.5 rounded-full text-center font-bold tracking-[-0.005em] transition-colors',
    'disabled:cursor-not-allowed off:border-2 off:border-dashed off:bg-transparent',
    onDark ? 'focus-ring-on-dark off:border-white/70 off:text-white' : 'focus-ring off:border-field off:text-ink-soft',
    wrap ? 'py-2.5 leading-tight' : 'whitespace-nowrap leading-none',
    onDark && variant === 'primary' ? PRIMARY_ON_DARK : VARIANTS[variant],
    (variant !== 'primary' && variant !== 'helper' && OUTLINE_SIZES[size]) || SIZES[size],
    block ? 'w-full' : '',
  ].join(' ');
}

/** A <button>. Like a plain button it has no default `type` — pass
    type="submit" or type="button" as the place needs. `loading` shows a
    spinner beside the label while its work is in progress; disabling the
    button meanwhile stays the caller's call, as it always was. */
export function Button({
  variant, size, block, onDark, wrap, loading = false, className = '', children, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle & { loading?: boolean }) {
  return (
    <button {...props} aria-busy={loading || undefined} className={`${buttonClass({ variant, size, block, onDark, wrap })} ${className}`}>
      {loading && <Spinner className="h-[1.15em] w-[1.15em]" />}
      {children}
    </button>
  );
}

/**
 * A link that looks like a button.
 *
 * `fullLoad` makes it the browser's own link, which loads the page afresh. For
 * every link to an event's page: with Next's, about 2 clicks in 100 did
 * nothing on a busy computer (React 19.2 can miss that the next page is
 * ready), and from one event's page to another about half (Dec 2026).
 */
export function ButtonLink({
  variant, size, block, onDark, wrap, fullLoad = false, className = '', ...props
}: ComponentProps<typeof Link> & ButtonStyle & { fullLoad?: boolean }) {
  const look = `${buttonClass({ variant, size, block, onDark, wrap })} ${className}`;
  return fullLoad ? <a {...(props as ComponentProps<'a'>)} className={look} /> : <Link {...props} className={look} />;
}

/** One of a set of choices that stays pressed (an age group, a month, an
    event type). Say which one is chosen with aria-pressed as well. */
export function chipClass(selected: boolean) {
  return `inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full border-[1.5px] px-[18px] text-base font-bold leading-none transition-colors focus-ring ${
    selected ? 'border-plum bg-plum text-white' : 'border-field text-ink hover:bg-lilac'
  }`;
}

/** One of a page's tabs (a blast's Preview, Send, Clicks and History). */
export function tabClass(selected: boolean) {
  return `inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full px-3 text-base font-bold leading-none transition-colors focus-ring sm:px-5 ${
    selected ? 'bg-plum text-white' : 'bg-lilac text-plum hover:bg-lilac-deep'
  }`;
}

/** A word that does something, in a table row or under a picture ("Edit",
    "Duplicate"). Removing something is rust. */
export function wordButtonClass(danger = false) {
  return `inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-[10px] px-2 text-base font-bold leading-none underline-offset-4 hover:underline focus-ring disabled:cursor-not-allowed disabled:text-ink-soft disabled:no-underline ${
    danger ? 'text-error' : 'text-violet'
  }`;
}

/** Inline text link. */
export const linkClass =
  'rounded-sm font-bold text-violet underline decoration-2 underline-offset-4 transition-colors hover:text-violet-hover focus-ring';

/** A link on a line of its own, with an arrow: "See all events →". */
export function ArrowLink({ className = '', children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={`${linkClass} inline-flex min-h-[44px] items-center gap-2 leading-[1.3] ${className}`}>
      {children}<Icon name="arrow-right" size={18} strokeWidth={2.2} />
    </Link>
  );
}
