'use client';

import { useEffect, useState } from 'react';
import { formatEventForViewer } from '@/lib/timezone';

/**
 * " (Sydney time)" after an event's time, for a reader whose own clock reads
 * differently, so they don't take it as their time (Gil). Only their browser
 * knows their clock, so it's added once the page is there.
 */
export default function ZoneNote({ startsAt, city }: { startsAt: string; city: string }) {
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => setNote(formatEventForViewer(startsAt, city).note), [startsAt, city]);
  return note ? <> ({note})</> : null;
}
