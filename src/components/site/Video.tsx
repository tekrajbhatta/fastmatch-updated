'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { Notice } from '@/components/site/form';
import { Spinner } from '@/components/Spinner';
import { NETWORK_ERROR } from '@/lib/networkError';

const PHONE = '(max-width: 767px)';

/**
 * One of our own videos, from public/video: <name>-1080p.mp4, <name>-720p.mp4
 * for phones, <name>.jpg (the picture before it starts) and <name>.vtt (the
 * captions, off until the viewer turns them on). Only the picture loads with
 * the page: the rest waits until someone presses play.
 *
 * The page arrives with the browser's own controls, so the video can be
 * played before this code runs. Then a play button takes their place until it
 * starts: Chrome on a computer has only a thin bar at the bottom.
 */
export default function Video({ name, title, className = '' }: { name: string; title: string; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<'controls' | 'button' | 'starting' | 'failed'>('controls');
  const file = (size: '720p' | '1080p') => `/video/${name}-${size}.mp4`;
  const picture = `/video/${name}.jpg`;

  useEffect(() => {
    if (video.current?.paused) setState('button');
  }, []);

  function start() {
    const v = video.current;
    if (!v || state === 'starting') return;
    // Set here, though the <source>s name the same files: with those, a browser
    // never says that nothing could be loaded. After that, a second press asks
    // again and goes on from where it stopped.
    const at = v.currentTime;
    v.src = file(window.matchMedia(PHONE).matches ? '720p' : '1080p');
    if (at) v.currentTime = at;
    setState('starting');
    // Stopped before it began (a locked phone, another app) is no failure: onPause brings the button back.
    v.play().catch((e) => { if (e.name !== 'AbortError') setState('failed'); });
  }

  function started() {
    // The button goes away now. Someone who pressed it with the keyboard goes on with the video's own controls.
    if (video.current && document.activeElement === button.current) {
      video.current.controls = true;
      video.current.focus({ preventScroll: true });
    }
    setState('controls');
  }

  return (
    <div className={className}>
      {/* The picture is behind the video too: Safari's engine takes it off as soon as play is pressed. */}
      <div className="relative aspect-video bg-cover" style={{ backgroundImage: `url(${picture})` }}>
        <video
          ref={video}
          controls={state === 'controls'}
          playsInline
          preload="none"
          poster={picture}
          aria-label={title}
          onPlaying={started}
          onPause={() => setState((s) => (s === 'starting' ? 'button' : s))}
          // Not a <source>'s: React passes those on, and the one for phones is one on a computer.
          onError={(e) => { if (e.target === e.currentTarget) setState('failed'); }}
          className="absolute inset-0 h-full w-full"
        >
          <source src={file('720p')} type="video/mp4" media={PHONE} />
          <source src={file('1080p')} type="video/mp4" />
          <track kind="captions" src={`/video/${name}.vtt`} srcLang="en-AU" label="English" />
        </video>
        {state !== 'controls' && (
          <div className="absolute inset-0 flex items-center justify-center">
            {/* after: a press anywhere on the picture counts. */}
            <button
              ref={button}
              type="button"
              onClick={start}
              aria-label={`Play the video: ${title}`}
              aria-busy={state === 'starting' || undefined}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-violet text-white transition-colors after:absolute after:inset-0 hover:bg-violet-hover active:bg-violet-press focus-ring md:h-20 md:w-20"
            >
              {state === 'starting' ? <Spinner className="h-6 w-6 md:h-9 md:w-9" /> : <Icon name="play" className="h-6 w-6 fill-current md:h-10 md:w-10" />}
            </button>
          </div>
        )}
      </div>
      {state === 'failed' && <div role="alert" className="p-3"><Notice tone="bad">{NETWORK_ERROR}</Notice></div>}
    </div>
  );
}
