'use client';

import type { MouseEvent } from 'react';
import { Icon } from '@/components/Icon';
import { buttonClass } from '@/components/site/button';

/**
 * "Watch how it works", at the top of the homepage: goes to the video further
 * down, and doesn't start it. The heading (#watch) and the whole video
 * (#watch-video) come into view together where the screen is high enough, and
 * the whole video where it isn't. The page's scroll padding (globals.css)
 * keeps both clear of the header and the bar at the bottom. Until this code
 * has loaded it's a plain link to the section.
 */
export default function WatchButton() {
  function go(e: MouseEvent) {
    const both = document.getElementById('watch');
    const video = document.getElementById('watch-video');
    if (!both || !video || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const page = getComputedStyle(document.documentElement);
    const room = window.innerHeight - (parseFloat(page.scrollPaddingTop) || 0) - (parseFloat(page.scrollPaddingBottom) || 0);
    const fits = (part: HTMLElement) => part.offsetHeight <= room;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (fits(both)) both.scrollIntoView({ behavior, block: 'center' });
    else video.scrollIntoView({ behavior, block: fits(video) ? 'end' : 'start' });
    // Pressed with the keyboard: the next press plays it.
    if (!e.detail) video.querySelector('button')?.focus({ preventScroll: true });
  }
  return (
    <a href="#how-it-works" onClick={go} className={`${buttonClass({ variant: 'secondary', size: 'hero' })} !gap-[11px] !pl-4 !pr-[26px] max-md:min-h-[56px] max-md:!gap-2.5 max-md:!pl-[13px] max-md:!pr-[18px]`}>
      <span className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full bg-violet text-white md:h-7 md:w-7"><Icon name="play" strokeWidth={0} size={14} className="fill-current" /></span>
      Watch how it works
    </a>
  );
}
