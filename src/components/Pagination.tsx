'use client';

import { useState } from 'react';
import { pageItems } from '@/lib/pageItems';
import { useIsPhone } from '@/lib/useMediaQuery';

/**
 * A list's page buttons: "Showing 51–100 of 49,673", First, Previous, the
 * page numbers around this one (src/lib/pageItems.ts), Next, Last, and
 * "Go to page" for a long list. Only the page being looked at is ever
 * loaded, so a list of 200,000 is as quick as one of 200.
 */
export default function Pagination({ page, totalPages, total, pageSize, onPage, disabled }: {
  page: number;
  totalPages: number;
  /** How many there are in all, for "Showing … of …". */
  total?: number;
  pageSize?: number;
  onPage: (page: number) => void;
  /** While a page is loading. */
  disabled?: boolean;
}) {
  const phone = useIsPhone();
  const [jump, setJump] = useState('');
  const go = (p: number) => {
    if (!disabled && Number.isInteger(p) && p >= 1 && p <= totalPages && p !== page) onPage(p);
  };
  const button = 'min-w-[2.5rem] rounded-lg border px-3 py-2 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40';
  const plain = `${button} border-plum/30 bg-white text-plum hover:bg-plum/10`;
  const showing = total != null && pageSize && total > 0
    ? `Showing ${((page - 1) * pageSize + 1).toLocaleString('en-AU')}–${Math.min(page * pageSize, total).toLocaleString('en-AU')} of ${total.toLocaleString('en-AU')}`
    : null;

  return (
    <nav aria-label="Pages" className="mt-4 flex flex-col items-center gap-3">
      {showing && <p className="text-sm text-ink/60">{showing}</p>}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {!phone && <button type="button" className={plain} onClick={() => go(1)} disabled={disabled || page <= 1}>« First</button>}
          <button type="button" className={plain} onClick={() => go(page - 1)} disabled={disabled || page <= 1} aria-label="Previous page">‹ Previous</button>
          {pageItems(page, totalPages, phone ? 1 : 2).map((item, i) => (item === 'gap'
            ? <span key={`gap-${i}`} className="px-1 text-ink/40" aria-hidden>…</span>
            : (
              <button
                key={item}
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                className={item === page ? `${button} border-plum bg-plum text-white` : plain}
                onClick={() => go(item)}
                disabled={disabled && item !== page}
              >
                {item.toLocaleString('en-AU')}
              </button>
            )))}
          <button type="button" className={plain} onClick={() => go(page + 1)} disabled={disabled || page >= totalPages} aria-label="Next page">Next ›</button>
          {!phone && <button type="button" className={plain} onClick={() => go(totalPages)} disabled={disabled || page >= totalPages}>Last »</button>}
        </div>
      )}
      {totalPages > 7 && (
        <form
          className="flex items-center gap-2 text-sm text-ink/60"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Math.round(Number(jump));
            if (Number.isFinite(n)) go(Math.min(Math.max(n, 1), totalPages));
            setJump('');
          }}
        >
          <label htmlFor="page-jump">Go to page</label>
          <input
            id="page-jump"
            type="number"
            inputMode="numeric"
            min={1}
            max={totalPages}
            value={jump}
            onChange={(e) => setJump(e.target.value)}
            placeholder={`1–${totalPages.toLocaleString('en-AU')}`}
            className="w-28 rounded-lg border border-ink/20 bg-white px-2 py-1.5 text-ink"
          />
          <button type="submit" className={plain} disabled={disabled || !jump.trim()}>Go</button>
        </form>
      )}
    </nav>
  );
}
