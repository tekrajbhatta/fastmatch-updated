'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

/**
 * A question or a short task in a box over the page: "Delete this venue?" and
 * "Confirm and send" in admin, choosing Date, Friend or Not interested at an event. It
 * shows wherever someone is on the page, which a box drawn above a long list
 * did not (it opened out of view).
 *
 * On a phone it rises from the bottom of the screen, where the thumb is; on
 * a computer it sits in the middle. Escape, or a tap outside the box, closes
 * it, unless `busy` (something is being saved): then it stays until done.
 * The page behind doesn't scroll while it's open. Focus moves into the box,
 * stays in it with Tab, and goes back to where it was afterwards.
 */
export default function Modal({
  title, onClose, busy = false, children, wide = false,
}: {
  title: ReactNode;
  onClose: () => void;
  busy?: boolean;
  children: ReactNode;
  /** For a box with an email preview in it. */
  wide?: boolean;
}) {
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  // Read inside the listeners, so they always see the latest value.
  const state = useRef({ busy, onClose });
  state.current = { busy, onClose };

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // A box to type in, if there is one; otherwise the dialog itself, never a
    // button: a stray Enter must not answer "Yes, delete" or "Send".
    const first = boxRef.current?.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea');
    (first ?? boxRef.current)?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !state.current.busy) state.current.onClose();
      if (e.key === 'Tab' && boxRef.current) stayInside(e, boxRef.current);
    }
    // Out of an email preview, a page of its own where that key isn't heard.
    function onFocus(e: FocusEvent) {
      if (!boxRef.current?.contains(e.target as Node)) boxRef.current?.focus();
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocus);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-night/55 sm:items-center sm:p-4"
      onClick={() => { if (!state.current.busy) onClose(); }}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-t-panel bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-float outline-none sm:rounded-panel sm:p-8 ${wide ? 'sm:max-w-xl' : 'sm:max-w-lg'}`}
      >
        <h2 id={titleId} className="mb-3 text-panel text-balance break-words text-ink">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** The answers, at the bottom right (side by side, as wide as the box, on a phone). The one that does it comes last. */
export function ModalActions({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-wrap justify-end gap-2.5 max-sm:[&>*]:flex-auto">{children}</div>;
}

/** Tab after the last thing in the box goes to the first, and Shift + Tab the other way: never to the page behind. */
function stayInside(e: KeyboardEvent, box: HTMLElement) {
  const stops = [...box.querySelectorAll<HTMLElement>('a[href], button:enabled, input:enabled, select:enabled, textarea:enabled, iframe, [tabindex="0"]')]
    .filter((el) => el.getClientRects().length > 0);
  const first = stops[0] ?? box;
  const last = stops[stops.length - 1] ?? box;
  const at = document.activeElement;
  const leaving = !box.contains(at) || (e.shiftKey ? at === first || at === box : at === last);
  if (!leaving) return;
  e.preventDefault();
  (e.shiftKey ? last : first).focus();
}
