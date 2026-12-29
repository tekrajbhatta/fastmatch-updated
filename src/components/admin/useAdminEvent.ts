'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * One event, for an admin page about it (GET /api/admin/events/:id). `event`
 * is null while it loads; `gone` then says why there's none (EventGone).
 * `onLoad` runs once with it, to fill in a form.
 */
export function useAdminEvent<T>(eventId: string, onLoad?: (event: T) => void) {
  const [event, setEvent] = useState<T | null>(null);
  const [gone, setGone] = useState<'missing' | 'unreachable' | null>(null);
  const loaded = useRef(onLoad);
  useEffect(() => {
    fetch(`/api/admin/events/${eventId}`).then(async (r) => {
      if (r.status === 404) { setGone('missing'); return; }
      if (!r.ok) throw new Error(`${r.status}`);
      const e: T = await r.json();
      setEvent(e);
      loaded.current?.(e);
    }).catch(() => setGone('unreachable'));
  }, [eventId]);
  return { event, gone };
}
