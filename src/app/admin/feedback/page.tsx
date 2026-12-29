'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Loader, TitleRow } from '@/components/ui';
import { linkClass } from '@/components/site/button';
import { FormError } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import Pagination from '@/components/Pagination';
import { NETWORK_ERROR } from '@/lib/networkError';
import { timeZoneForCity } from '@/lib/timezone';

interface Item {
  id: string;
  message: string;
  createdAt: string;
  member: { id: string; name: string; email: string; mobile: string };
  event: { id: string; number: number; name: string; startsAt: string; venue: { name: string }; city?: { name: string } } | null;
}

/** As many as the API sends at a time (src/app/api/admin/feedback/route.ts). */
const PAGE_SIZE = 20;

/** "Member Feedback", as on the old admin: every message members have sent, newest first. */
export default function MemberFeedbackPage() {
  const [data, setData] = useState<{ items: Item[]; page: number; totalPages: number; total: number } | null>(null);

  const [loading, setLoading] = useState(true);
  // The page that couldn't be loaded, for "Try again".
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const top = useRef<HTMLDivElement>(null);

  function load(page: number, toTop = false) {
    setLoading(true);
    setFailedPage(null);
    fetch(`/api/admin/feedback?page=${page}`).then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      setData(await r.json());
    }).catch(() => setFailedPage(page)).finally(() => {
      setLoading(false);
      if (toTop) top.current?.scrollIntoView();
    });
  }
  useEffect(() => { load(1); }, []);

  return (
    <div className="flex flex-col gap-6">
      <TitleRow title="Member Feedback" help="Everything members have sent from the Feedback page, newest first. Each one is also emailed to gil@fastmatch.com.au as it arrives." />

      <div ref={top} className="scroll-mt-28">
        {!data && loading && <Loader label="Loading feedback…" />}
        {failedPage !== null && (
          <Card className="mx-auto w-full max-w-md">
            <FormError className="mb-4">{NETWORK_ERROR}</FormError>
            <Button type="button" variant="ghost" onClick={() => load(failedPage, !!data)} className="w-full">Try again</Button>
          </Card>
        )}
        {data && failedPage === null && (data.items.length === 0 ? <NothingHere title="No feedback yet" /> : (
          <ul className="flex flex-col gap-3.5">
            {data.items.map((f) => (
              <li key={f.id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 leading-[1.45] text-ink-soft">
                    <div className="min-w-0">
                      <h2 className="break-words text-title"><Link href={`/admin/members/${f.member.id}`} className={`${linkClass} tap-room [--tap-down:0px] [--tap-up:16px]`}>{f.member.name}</Link></h2>
                      <p className="mt-1 [overflow-wrap:anywhere]"><a href={`mailto:${f.member.email}`} className="tap-room rounded-sm underline-offset-4 [--tap-down:14px] [--tap-up:2px] hover:text-violet hover:underline focus-ring">{f.member.email}</a>{f.member.mobile && <> · <span className="whitespace-nowrap">{f.member.mobile}</span></>}</p>
                    </div>
                    <p className="whitespace-nowrap">
                      {new Date(f.createdAt).toLocaleString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <p className="mt-3 break-words leading-[1.45] text-ink-soft">
                    {f.event ? (
                      <>
                        About event{' '}
                        <Link href={`/admin/events/${f.event.id}`} className={linkClass}>
                          #{f.event.number} {f.event.name} at {f.event.venue.name}, {new Date(f.event.startsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: timeZoneForCity(f.event.city?.name) })}
                        </Link>
                      </>
                    ) : 'General comment'}
                  </p>
                  {/* Plain text; line breaks kept. */}
                  <p className="mt-3 whitespace-pre-line rounded-tile bg-mist px-4 py-3.5 leading-[1.55] text-ink [overflow-wrap:anywhere]">{f.message}</p>
                </Card>
              </li>
            ))}
          </ul>
        ))}
        {data && failedPage === null && data.total > 0 && (
          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} pageSize={PAGE_SIZE} things={data.total === 1 ? 'message' : 'messages'} onPage={(p) => load(p, true)} disabled={loading} />
        )}
      </div>
    </div>
  );
}
