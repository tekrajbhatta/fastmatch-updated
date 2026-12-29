'use client';

import { useState } from 'react';
import { pageItems } from '@/lib/pageItems';
import { useIsPhone } from '@/lib/useMediaQuery';
import { CONTROL } from '@/components/controlClass';
import { buttonClass } from '@/components/site/button';

/**
 * A list's page buttons: "Showing 51–100 of 49,673", First, Previous, the
 * page numbers around this one (src/lib/pageItems.ts), Next, Last, and
 * "Go to page". A short list (seven pages at most) has no First, Last or "Go
 * to page": its first and last numbers are always there.
 */
export default function Pagination({ page, totalPages, total, pageSize, things, onPage, disabled }: {
  page: number;
  totalPages: number;
  /** How many there are in all, for "Showing … of …". */
  total?: number;
  pageSize?: number;
  /** What they are: "Showing 1–10 of 38 events". */
  things?: string;
  onPage: (page: number) => void;
  /** While a page is loading. */
  disabled?: boolean;
}) {
  const phone = useIsPhone();
  const [jump, setJump] = useState('');
  const long = totalPages > 7;
  const go = (p: number) => {
    if (!disabled && Number.isInteger(p) && p >= 1 && p <= totalPages && p !== page) onPage(p);
  };
  // Previous, Next, First and Last are words; the numbers are round buttons,
  // with this page's in plum.
  const word = 'inline-flex min-h-[44px] items-center rounded-[10px] px-2 text-base font-bold leading-none text-violet underline-offset-4 hover:underline focus-ring disabled:cursor-not-allowed disabled:font-semibold disabled:text-[#6F6480] disabled:no-underline';
  const number = (current: boolean) =>
    `inline-flex h-11 min-w-[44px] items-center justify-center rounded-full px-3 text-base font-bold leading-none transition-colors focus-ring ${
      current ? 'bg-plum text-white' : 'text-ink hover:bg-lilac disabled:cursor-not-allowed disabled:text-[#6F6480] disabled:hover:bg-transparent'
    }`;
  const showing = total != null && pageSize && total > 0
    ? `Showing ${((page - 1) * pageSize + 1).toLocaleString('en-AU')}–${Math.min(page * pageSize, total).toLocaleString('en-AU')} of ${total.toLocaleString('en-AU')}${things ? ` ${things}` : ''}`
    : null;

  return (
    <nav aria-label="Pages" className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 md:justify-between">
      {showing && <p className="text-base text-ink-soft">{showing}</p>}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {long && !phone && <button type="button" className={word} onClick={() => go(1)} disabled={disabled || page <= 1}>First</button>}
            <button type="button" className={word} onClick={() => go(page - 1)} disabled={disabled || page <= 1} aria-label="Previous page">Previous</button>
            {pageItems(page, totalPages, phone ? 1 : 2).map((item, i) => (item === 'gap'
              ? <span key={`gap-${i}`} className="px-1.5 text-ink-soft" aria-hidden>…</span>
              : (
                <button
                  key={item}
                  type="button"
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? 'page' : undefined}
                  className={number(item === page)}
                  onClick={() => go(item)}
                  disabled={disabled && item !== page}
                >
                  {item.toLocaleString('en-AU')}
                </button>
              )))}
            <button type="button" className={word} onClick={() => go(page + 1)} disabled={disabled || page >= totalPages} aria-label="Next page">Next</button>
            {long && !phone && <button type="button" className={word} onClick={() => go(totalPages)} disabled={disabled || page >= totalPages}>Last</button>}
          </div>
        )}
        {long && (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Math.round(Number(jump));
              if (Number.isFinite(n)) go(Math.min(Math.max(n, 1), totalPages));
              setJump('');
            }}
          >
            <label htmlFor="page-jump" className="whitespace-nowrap text-base font-semibold text-ink-soft">Go to page</label>
            {/* The wrapper sets the width: the box itself fills it. */}
            <span className="block w-[104px]">
              <input
                id="page-jump"
                type="number"
                inputMode="numeric"
                min={1}
                max={totalPages}
                value={jump}
                onChange={(e) => setJump(e.target.value)}
                placeholder={`1–${totalPages.toLocaleString('en-AU')}`}
                className={`${CONTROL} h-11 px-3 text-center`}
              />
            </span>
            <button type="submit" className={buttonClass({ variant: 'secondary', size: 'sm' })} disabled={disabled || !jump.trim()}>Go</button>
          </form>
        )}
      </div>
    </nav>
  );
}
