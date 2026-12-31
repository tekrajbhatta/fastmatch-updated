'use client';

import {
  cloneElement, useId, useState,
  type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import { CONTROL, SELECT } from '@/components/controlClass';
import { Icon, type IconName } from '@/components/Icon';
import { useKeepTyped } from '@/components/site/useKeepTyped';

// Form controls for the member-facing site. Admin has its own, a little
// lower, in components/ui.tsx; both draw the box with controlClass.ts.
//
// Labels sit above fields, bold, sentence case. An error turns the box's edge
// rust, with the message below it beside an icon, and aria-invalid /
// aria-describedby on the control.

/**
 * Label + one control + optional hint and error. The control is given its
 * id, aria-describedby and aria-invalid here, so callers just pass it in.
 * `aside` is a link at the right of the label ("Forgot password?"). It comes
 * after the box for the Tab key, so the way from Email to Password stays short.
 */
export function Field({
  label, aside, hint, error, children, className = '',
}: {
  label: ReactNode;
  aside?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode | null;
  children: ReactElement;
  className?: string;
}) {
  const id = useId();
  const box = useKeepTyped<HTMLDivElement>();
  const childProps = children.props as { id?: string; 'aria-describedby'?: string };
  const controlId = childProps.id ?? `${id}-control`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [childProps['aria-describedby'], hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div ref={box} className={`relative flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={controlId} className="text-base font-bold leading-[1.2] text-ink">{label}</label>
      {cloneElement(children as ReactElement<Record<string, unknown>>, {
        id: controlId,
        'aria-describedby': describedBy,
        ...(error ? { 'aria-invalid': true } : {}),
      })}
      {aside && <div className="absolute right-0 top-0 text-base leading-[1.2]">{aside}</div>}
      {hint && <p id={hintId} className="text-base leading-snug text-ink-soft">{hint}</p>}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${CONTROL} h-[52px] px-4 ${className}`} />;
}

/** A password box with Show / Hide inside its right-hand end, to check what was typed. `low`: the admin's boxes are 48px high. */
export function PasswordInput({ low = false, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> & { low?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <TextInput {...props} type={shown ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} className={`pr-[84px] ${low ? '!h-12' : ''}`} />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        className={`absolute right-1.5 h-11 min-w-[64px] rounded-[10px] px-2.5 text-base font-bold leading-none text-violet transition-colors hover:bg-lilac focus-ring ${low ? 'top-0.5' : 'top-1'}`}
      >
        {shown ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

/** A search box, with a magnifying glass in it. `low`: 48px high, for the admin. */
export function SearchInput({ className = '', low = false, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { low?: boolean }) {
  return (
    <div className={`relative ${className}`}>
      <Icon name="search" size={20} strokeWidth={1.75} className="pointer-events-none absolute left-[15px] top-1/2 -translate-y-1/2 text-ink-soft" />
      <input type="search" {...props} className={`${CONTROL} ${low ? 'h-12' : 'h-[52px]'} text-ellipsis pl-[46px] pr-4`} />
    </div>
  );
}

export function SelectInput({ className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${CONTROL} ${SELECT} h-[52px] ${className}`}>{children}</select>;
}

export function TextArea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${CONTROL} min-h-[150px] resize-y px-4 py-[13px] leading-normal ${className}`} />;
}

/** A tick box with its words beside it. */
export function Checkbox({
  children, className = '', ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { children: ReactNode }) {
  const box = useKeepTyped<HTMLLabelElement>();
  return (
    <label ref={box} className={`flex min-h-[44px] cursor-pointer items-start gap-3 ${className}`}>
      <input type="checkbox" {...props} className="h-6 w-6 flex-none cursor-pointer rounded-md focus-ring disabled:cursor-not-allowed" />
      <span className="text-base text-ink-soft">{children}</span>
    </label>
  );
}

/** Radio group drawn as side-by-side option tiles (Gender on sign up). */
export function RadioCards<T extends string>({
  legend, name, value, options, onChange, required, disabled,
}: {
  legend: ReactNode;
  name: string;
  value: T | '';
  options: ReadonlyArray<{ value: T; label: ReactNode }>;
  onChange: (value: T) => void;
  required?: boolean;
  disabled?: boolean;
}) {
  const box = useKeepTyped<HTMLFieldSetElement>();
  return (
    <fieldset ref={box} className="min-w-0">
      <legend className="mb-2 text-base font-bold leading-[1.2] text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((o) => (
          <label
            key={o.value}
            className="flex min-h-[52px] min-w-0 flex-[1_1_120px] cursor-pointer items-center gap-3 rounded-field border-[1.5px] border-field bg-white px-4 text-base font-bold leading-[1.2] text-ink transition-[border-color,background-color,box-shadow] hover:border-ink has-[:checked]:border-violet has-[:checked]:bg-lilac has-[:focus-visible]:border-violet has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              required={required}
              disabled={disabled}
              className="h-5 w-5 flex-none focus:outline-none"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The message under one field. */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-base font-semibold leading-[1.3] text-error">
      <Icon name="alert" size={16} className="mt-0.5" />
      <span>{children}</span>
    </p>
  );
}

/** A message about the whole form (usually the API's own words). */
export function FormError({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div role="alert" className={`flex items-start gap-1.5 text-base font-semibold leading-[1.3] text-error ${className}`}>
      <Icon name="alert" size={16} className="mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

/** Confirmation that something worked. */
export function FormSuccess({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" className={`flex items-start gap-2.5 rounded-tile bg-lime-soft px-4 py-3.5 text-base font-semibold text-ink ${className}`}>
      <span aria-hidden="true" className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-lime text-plum">
        <Icon name="check" size={14} strokeWidth={2.6} />
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const NOTICE_TONES = {
  info: { box: 'bg-lilac text-ink-soft', mark: 'text-violet', icon: 'info' },
  good: { box: 'bg-lime-soft text-ink', mark: 'text-moss', icon: 'check' },
  warn: { box: 'bg-amber-soft text-ink', mark: 'text-amber', icon: 'alert' },
  bad: { box: 'bg-error-soft text-ink', mark: 'text-error', icon: 'alert' },
} as const;

/** A heads-up box (e.g. "please accept the terms"), neutral unless `tone` says
    otherwise. Put the words that matter most in bold ink. `className` lays
    out what's inside. */
export function Notice({ children, tone = 'info', icon, className = '' }: { children: ReactNode; tone?: keyof typeof NOTICE_TONES; icon?: IconName; className?: string }) {
  const look = NOTICE_TONES[tone];
  return (
    <div className={`flex items-start gap-2.5 rounded-tile px-4 py-3.5 text-base ${look.box}`}>
      <Icon name={icon ?? look.icon} className={`mt-0.5 ${look.mark}`} />
      <div className={`min-w-0 flex-1 ${className}`}>{children}</div>
    </div>
  );
}
