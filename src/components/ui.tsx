import { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { CONTROL, SELECT } from '@/components/controlClass';
import { Icon } from '@/components/Icon';
import { Spinner } from '@/components/Spinner';
import { buttonClass } from '@/components/site/button';
import { BackLink as SiteBackLink } from '@/components/site/layout';

// Admin's own pieces. They share their looks with the member-facing site
// (controlClass.ts, components/site), a size smaller: the boxes and buttons
// are 48px high here.

export function Field({ label, children, error }: { label: string; children: ReactNode; error?: string | null }) {
  return (
    <div className="mb-4">
      <label className="mb-2 block text-base font-bold leading-[1.2] text-ink">{label}</label>
      {children}
      {/* What's wrong with this box, right under it. */}
      {error && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-base font-semibold leading-[1.3] text-error">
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

const BUTTON_VARIANT = { primary: 'primary', ghost: 'secondary', danger: 'danger' } as const;

export function Button({
  variant = 'primary',
  className = '',
  loading = false,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger'; loading?: boolean }) {
  // `loading` adds a spinner beside the label while the action runs.
  // Disabled-while-busy is still up to the caller, as before.
  return (
    <button {...props} aria-busy={loading || undefined} className={`${buttonClass({ variant: BUTTON_VARIANT[variant], size: 'card', wrap: true })} ${className}`}>
      {loading && <Spinner className="h-[1.15em] w-[1.15em]" />}
      {children}
    </button>
  );
}

/**
 * The top of an admin page: its title, a line of help, and at the right what
 * can be started here ("New event"): size "card" buttons with an icon first.
 * On a phone they go underneath, as wide as the screen between them.
 */
export function TitleRow({ title, help, children }: { title: ReactNode; help?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-[1_1_20rem] flex-col gap-1.5">
        <h1 className="text-h1-admin text-balance break-words text-ink">{title}</h1>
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

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-admin border border-line bg-white p-5 shadow-flat sm:p-6 ${className}`}>{children}</div>;
}

/**
 * The white card a table sits in, scrolling sideways by itself when the
 * screen is narrower than the table. Give the table the class `admin-table`
 * (globals.css): it draws the heading row, the padding and the lines.
 */
export function TableCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`overflow-x-auto rounded-admin border border-line bg-white shadow-flat ${className}`}>{children}</div>;
}

export function Badge({ children, tone = 'green' }: { children: ReactNode; tone?: 'green' | 'plum' | 'muted' }) {
  const styles = {
    green: 'bg-lime-soft text-moss',
    plum: 'bg-lilac text-plum',
    muted: 'bg-ink/[.08] text-ink-soft',
  };
  return <span className={`inline-flex items-center gap-[7px] whitespace-nowrap rounded-full px-3 py-[7px] text-base font-bold leading-none ${styles[tone]}`}>{children}</span>;
}
