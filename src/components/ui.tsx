import {
  Children, cloneElement, isValidElement, useId,
  type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import { CONTROL, SELECT } from '@/components/controlClass';
import { Icon, circleClass, type IconName } from '@/components/Icon';
import { Spinner } from '@/components/Spinner';
import { buttonClass } from '@/components/site/button';
import { BackLink as SiteBackLink } from '@/components/site/layout';

// Admin's own pieces. They share their looks with the member-facing site
// (controlClass.ts, components/site), a size smaller: the boxes and buttons
// are 48px high here.

/**
 * A label, its box and what's wrong with it. The box is the first one in
 * `children` (a line of help may follow it): it's given the label's id and
 * turns rust with an error. Something that isn't a box, such as a picture
 * already chosen, is left as it is. For a box of another kind (one with Show
 * and Hide), give both the same id: `boxId`.
 */
export function Field({ label, children, error, className = '', boxId: given }: { label: ReactNode; children: ReactNode; error?: string | null; className?: string; boxId?: string }) {
  const id = useId();
  const parts = Children.toArray(children);
  const at = parts.findIndex((c) => isValidElement(c) && BOXES.includes(c.type));
  const box = parts[at] as ReactElement<{ id?: string; 'aria-describedby'?: string }> | undefined;
  const boxId = given ?? (box && (box.props.id ?? `${id}-box`));
  if (box) {
    parts[at] = cloneElement(box as ReactElement<Record<string, unknown>>, {
      id: boxId,
      ...(error ? { 'aria-invalid': true, 'aria-describedby': [box.props['aria-describedby'], `${id}-error`].filter(Boolean).join(' ') } : {}),
    });
  }
  return (
    <div className={`mb-4 min-w-0 ${className}`}>
      <label htmlFor={boxId} className="mb-2 block text-base font-bold leading-[1.2] text-ink">{label}</label>
      {parts}
      {/* What's wrong with this box, right under it. */}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 flex items-start gap-1.5 text-base font-semibold leading-[1.3] text-error">
          <Icon name="alert" size={16} className="mt-0.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  // Two date boxes side by side have little room: without this, Chrome's
  // calendar button covers the end of the date.
  const pad = props.type?.startsWith('date') ? 'px-3 [&::-webkit-calendar-picker-indicator]:ml-1' : 'px-4';
  return <input {...props} className={`${CONTROL} h-12 ${pad} ${props.className ?? ''}`} />;
}

/** Its height comes from `rows`. */
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${CONTROL} block resize-y px-4 py-[13px] leading-normal ${props.className ?? ''}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${CONTROL} ${SELECT} h-12 ${props.className ?? ''}`} />;
}

const BOXES: unknown[] = ['input', 'select', 'textarea', Input, Select, Textarea];

/** A tick box, what it means, and a line of help under that. */
export function Tick({ label, hint, className = '', ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label className={`flex min-h-[44px] cursor-pointer gap-3 ${hint ? 'items-start' : 'items-center'} ${className}`}>
      <input type="checkbox" {...props} className={`h-5 w-5 flex-none cursor-pointer rounded focus-ring disabled:cursor-not-allowed ${hint ? 'mt-0.5' : ''}`} />
      <span className="min-w-0">
        <span className="font-bold text-ink">{label}</span>
        {hint && <span className="mt-0.5 block leading-[1.45] text-ink-soft">{hint}</span>}
      </span>
    </label>
  );
}

const BUTTON_VARIANT = { primary: 'primary', helper: 'helper', ghost: 'secondary', danger: 'danger', dangerSolid: 'dangerSolid' } as const;

export function Button({
  variant = 'primary',
  size = 'card',
  className = '',
  loading = false,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { /** What each is for: components/site/button.tsx. */ variant?: keyof typeof BUTTON_VARIANT; /** 'sm': in a table's row. */ size?: 'card' | 'sm'; loading?: boolean }) {
  // `loading` adds a spinner beside the label while the action runs.
  // Disabled-while-busy is still up to the caller, as before.
  return (
    <button {...props} aria-busy={loading || undefined} className={`${buttonClass({ variant: BUTTON_VARIANT[variant], size, wrap: true })} ${className}`}>
      {loading && <Spinner className="h-[1.15em] w-[1.15em]" />}
      {children}
    </button>
  );
}

/**
 * The top of an admin page: its title, a line of help, and at the right what
 * can be started here ("New event"): size "card" buttons with an icon first.
 * On a phone they go underneath, as wide as the screen between them. `pills`
 * say where the thing in the title stands, right after it.
 */
export function TitleRow({ title, pills, help, children }: { title: ReactNode; pills?: ReactNode; help?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <h1 className="min-w-0 text-h1-admin text-balance break-words text-ink">{title}</h1>
          {pills}
        </div>
        {help && <p className="max-w-[52em] leading-normal text-ink-soft">{help}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2.5 max-sm:w-full max-sm:[&>*]:flex-1">{children}</div>}
    </div>
  );
}

/** "← Back to …" at the top of an admin page, to the page it sits under. */
export function BackLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return <SiteBackLink href={href} label={children} className={`mb-2 ${className}`} />;
}

/** A page's or panel's content while it loads. */
export function Loader({ label = 'Loading…', className = '' }: { label?: string; className?: string }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 py-12 text-base font-semibold text-ink-soft ${className}`}>
      <Spinner className="h-6 w-6 text-violet" />
      <span>{label}</span>
    </div>
  );
}

/** The white panel a form sits in: for the <form> itself. */
export const FORM_PANEL = 'rounded-card border border-line bg-white p-5 shadow-card sm:px-[30px] sm:pb-[30px] sm:pt-7';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-admin border border-line bg-white p-5 shadow-flat sm:p-6 ${className}`}>{children}</div>;
}

/**
 * The white card a table sits in, scrolling sideways by itself when the
 * screen is narrower than the table. Give the table the class `admin-table`
 * (globals.css): it draws the heading row, the padding and the lines. A table
 * with nothing to press in it needs a `label`: the keyboard can then scroll it.
 */
export function TableCard({ children, label, className = '' }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <div {...(label ? { role: 'region', 'aria-label': label, tabIndex: 0 } : {})} className={`overflow-x-auto rounded-admin border border-line bg-white shadow-flat ${label ? 'focus-ring' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function Badge({ children, tone = 'green' }: { children: ReactNode; tone?: 'green' | 'lime' | 'plum' | 'blush' | 'muted' | 'amber' | 'red' }) {
  const styles = {
    green: 'bg-lime-soft text-moss',
    lime: 'bg-lime text-plum', // checked in
    plum: 'bg-lilac text-plum',
    blush: 'bg-blush text-plum', // a date match: its heart is red
    muted: 'bg-ink/[.08] text-ink-soft',
    amber: 'bg-amber-soft text-amber', // a draft, not paid yet
    red: 'bg-error-soft text-error', // cancelled
  };
  return <span className={`inline-flex items-center gap-[7px] whitespace-nowrap rounded-full px-3 py-[7px] text-base font-bold leading-none ${styles[tone]}`}>{children}</span>;
}

/** A number in a table's cell: green, or grey for none. */
export function CountPill({ children }: { children: number }) {
  return <span className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 font-bold leading-none ${children > 0 ? 'bg-lime-soft text-moss' : 'bg-ink/[.08] text-ink-soft'}`}>{children.toLocaleString('en-AU')}</span>;
}

// A list that isn't a table: rows in one white card with a line between them.
// A row's name is a link where it opens something.
export const ROWS = 'divide-y divide-line rounded-admin border border-line bg-white leading-[1.45] text-ink-soft shadow-flat';
export const ROW = 'flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-5 py-3.5 sm:px-6';
export const ROW_NAME = 'tap-room min-w-0 break-words rounded-sm font-bold text-ink underline-offset-4 hover:text-violet hover:underline focus-ring';

/** A figure and what it counts, with an icon: a few side by side above a list. `children` go under it (a bar, say). */
export function Figure({ icon, value, label, children }: { icon: IconName; value: ReactNode; label: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-4 rounded-admin border border-line bg-white px-[22px] py-[18px] shadow-flat">
      <span aria-hidden="true" className={`flex h-12 w-12 flex-none items-center justify-center rounded-full ${circleClass(icon)}`}><Icon name={icon} size={24} strokeWidth={1.9} /></span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-[24px] font-extrabold leading-[1.2] tracking-[-0.02em] text-ink">{value}</p>
        <p className="leading-[1.4] text-ink-soft">{label}</p>
        {children}
      </div>
    </div>
  );
}
