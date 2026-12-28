import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const never = () => () => {};

/**
 * Keeps what someone typed, ticked or chose before the page had started.
 *
 * On a slow phone the form shows well before its code arrives. React then
 * takes over with its boxes empty and never asks what's in them, so an email
 * typed (or filled in by the browser) in the meantime was sent as "", and
 * "Female" as "Male". This tells React about each one, as if it had been
 * typed just now. Put the ref round the boxes: Field, Checkbox and RadioCards
 * do.
 */
export function useKeepTyped<T extends HTMLElement>(): RefObject<T | null> {
  const box = useRef<T>(null);
  // Only for a form that came from the server: one drawn in the browser starts right.
  const fromServer = useRef(useSyncExternalStore(never, () => false, () => true));

  useEffect(() => {
    if (!fromServer.current) return;
    fromServer.current = false;
    for (const control of box.current?.querySelectorAll<Control>('input, select, textarea') ?? []) {
      const tellReact = changedEarly(control);
      // One at a time: a form that keeps its boxes together ({ ...form, name })
      // has to be drawn with one before it hears of the next.
      if (tellReact) queueMicrotask(tellReact);
    }
  }, []);

  return box;
}

/** What to do about a control that isn't as the server sent it. Null when it is. */
function changedEarly(control: Control): (() => void) | null {
  if (control instanceof HTMLSelectElement) {
    const chosen = control.value;
    const sent = [...control.options].find((o) => o.defaultSelected);
    if (!sent || sent.selected) return null;
    return () => {
      control.value = chosen;
      control.dispatchEvent(new Event('change', { bubbles: true }));
    };
  }

  if (control.type === 'checkbox' || control.type === 'radio') {
    const { checked, defaultChecked } = control as HTMLInputElement;
    // Of two radio buttons, only the one now chosen has something to say.
    if (checked === defaultChecked || (control.type === 'radio' && !checked)) return null;
    return () => {
      (control as HTMLInputElement).checked = !checked;
      control.click();
    };
  }

  // The cursor's place is read now: React may empty the box before its turn comes.
  const { value: typed, selectionStart, selectionEnd } = control;
  if (typed === control.defaultValue || control.type === 'file') return null;
  return () => {
    // React hears of a change only when the box differs from what React last
    // put there: empty it React's way, then fill it the browser's own way.
    control.value = '';
    const browsers = control instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(browsers, 'value')?.set?.call(control, typed);
    control.dispatchEvent(new Event('input', { bubbles: true }));
    // The cursor back where it was. (An email box doesn't say where: it goes to the end.)
    if (selectionStart !== null && document.activeElement === control) control.setSelectionRange(selectionStart, selectionEnd);
  };
}
