'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Icon } from '@/components/Icon';
import { Notice } from '@/components/site/form';
import { Spinner } from '@/components/Spinner';
import { NETWORK_ERROR } from '@/lib/networkError';

const TITLE = 'How FastMatch speed dating works';
// In public/video: -1080p.mp4, -720p.mp4 for phones, .svg (the cover) and .vtt (the captions).
const FILES = '/video/how-it-works';

/**
 * Our video about a speed dating event, on How speed dating works and the
 * homepage. A drawn cover, all of it one button, until someone presses play:
 * only then does the video load. Then the browser's own controls, with
 * captions to turn on. `lazy`: the cover waits until it's nearly in view.
 * `className` has the corners.
 */
export default function Video({ lazy = false, className = '' }: { lazy?: boolean; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<'cover' | 'starting' | 'playing' | 'failed'>('cover');

  function start() {
    const v = video.current;
    if (!v || state === 'starting') return;
    // After a failure this asks again, and goes on from where it stopped.
    const at = v.currentTime;
    v.src = `${FILES}-${window.matchMedia('(max-width: 767px)').matches ? '720p' : '1080p'}.mp4`;
    if (at) v.currentTime = at;
    setState('starting');
    // Stopped before it began (a locked phone, another app) is no failure: onPause brings the cover back.
    v.play().catch((e) => { if (e.name !== 'AbortError') setState('failed'); });
  }

  // The cover has gone: whoever pressed it goes on with the player, unless they've moved on to something else.
  const pressed = useRef(false);
  function started() {
    pressed.current = [button.current, document.body].includes(document.activeElement as HTMLButtonElement);
    setState('playing');
  }
  useEffect(() => {
    if (state === 'playing' && pressed.current) video.current?.focus({ preventScroll: true });
    pressed.current = false;
  }, [state]);

  const cover = state !== 'playing';
  return (
    <div>
      <div className={`relative aspect-video overflow-hidden bg-lilac focus-ring-within ${className}`}>
        <video
          ref={video}
          controls={!cover}
          aria-hidden={cover || undefined}
          playsInline
          preload="none"
          aria-label={TITLE}
          onPlaying={started}
          onPause={() => setState((s) => (s === 'starting' ? 'cover' : s))}
          onError={(e) => { if (e.target === e.currentTarget) setState('failed'); }} // not the captions'
          className="absolute inset-0 h-full w-full outline-none"
        >
          <track kind="captions" src={`${FILES}.vtt`} srcLang="en-AU" label="English" />
        </video>
        {cover && (
          <button
            ref={button}
            type="button"
            onClick={start}
            aria-label="Watch the video: how FastMatch speed dating works. 1 minute 17 seconds, with captions."
            aria-busy={state === 'starting' || undefined}
            className="group absolute inset-0 block h-full w-full outline-none"
          >
            <Image src={`${FILES}.svg`} alt="" width={1360} height={765} priority={!lazy} className="h-full w-full object-cover" />
            <span className="absolute left-1/2 top-1/2 flex h-[60px] w-[60px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-violet text-white ring-[5px] ring-white/[.78] transition-colors group-hover:bg-violet-hover group-active:bg-violet-press md:h-[84px] md:w-[84px] md:ring-8">
              {state === 'starting' ? <Spinner className="h-7 w-7 md:h-9 md:w-9" /> : <Icon name="play" strokeWidth={0} className="h-[52%] w-[52%] fill-current" />}
            </span>
            <span className="absolute right-2.5 top-2.5 rounded-full bg-white px-3 py-[7px] text-base font-bold leading-none text-ink md:right-4 md:top-4 md:px-[15px] md:py-2.5">1 min 17 sec</span>
          </button>
        )}
      </div>
      {state === 'failed' && <div role="alert" className="mt-3"><Notice tone="bad">{NETWORK_ERROR}</Notice></div>}
    </div>
  );
}
