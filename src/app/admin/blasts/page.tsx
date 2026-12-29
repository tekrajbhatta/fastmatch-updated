'use client';

import { Fragment, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/Icon';
import { Card, Loader, TableCard, TitleRow } from '@/components/ui';
import { BlastIcon, BlastPills, blastType } from '@/components/admin/blastLook';
import { ButtonLink, buttonClass, wordButtonClass } from '@/components/site/button';
import { FormError } from '@/components/site/form';
import { NothingHere } from '@/components/site/layout';
import LoadFailed from '@/components/site/LoadFailed';
import { Spinner } from '@/components/Spinner';
import { NETWORK_ERROR } from '@/lib/networkError';
import { useNarrowerThan } from '@/lib/useMediaQuery';
import { openAfresh } from '@/lib/openAfresh';

interface Campaign { id: string; title: string; hasBeenSent: boolean; blastStatus: string; sendEmail: boolean; sendSms: boolean; reusable: boolean; }

export default function BlastsListPage() {
  const router = useRouter();
  const [blasts, setBlasts] = useState<Campaign[]>([]);
  // False until the first fetch returns, so the list doesn't claim to be empty while loading.
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [duplicating, setDuplicating] = useState<string | null>(null);
  // Shown at the blast it's about: the list can be long.
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const asCards = useNarrowerThan(1024);

  useEffect(() => {
    fetch('/api/admin/campaigns').then(async (r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      setBlasts(await r.json());
      setLoaded(true);
    }).catch(() => setLoadFailed(true));
  }, []);

  // Copies every field, then opens the copy for editing — as Duplicate event does.
  async function duplicate(id: string) {
    setDuplicating(id);
    setError(null);
    const res = await fetch(`/api/admin/campaigns/${id}/duplicate`, { method: 'POST' }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (res?.ok) { openAfresh(`/admin/blasts/${data.id}/edit`); return; }
    setDuplicating(null);
    setError({ id, text: !res ? NETWORK_ERROR : typeof data.error === 'string' ? data.error : 'Could not duplicate that blast.' });
  }

  const href = (b: Campaign) => `/admin/blasts/${b.id}`;
  const shortcuts = (b: Campaign) => {
    const which = <span className="sr-only"> {b.title}</span>;
    return (
      <>
        <Link href={`${href(b)}/edit`} className={wordButtonClass()}>Edit{which}</Link>
        <button type="button" onClick={() => duplicate(b.id)} disabled={duplicating !== null} className={wordButtonClass()}>
          {duplicating === b.id && <Spinner className="h-4 w-4" />}
          {duplicating === b.id ? 'Duplicating…' : 'Duplicate'}{which}
        </button>
        {/* Same destination as clicking the row (preview, send,
            history) — a visible target, as on the events list. */}
        <Link href={href(b)} className={`${buttonClass({ variant: 'secondary', size: 'sm' })} max-sm:ml-auto`}>Manage{which}</Link>
      </>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <TitleRow title="Blasts" help="Create a newsletter or SMS blast, filter who it goes to, then send.">
        <ButtonLink href="/admin/blasts/new" size="card"><Icon name="plus" size={19} strokeWidth={2.3} />Create a new blast</ButtonLink>
      </TitleRow>

      {loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card>
        : !loaded ? <Loader label="Loading blasts…" />
        : blasts.length === 0 ? <NothingHere title="No blasts yet" action={<ButtonLink href="/admin/blasts/new" size="card">Create a new blast</ButtonLink>} />
        : asCards ? (
          <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {blasts.map((b) => (
              <li key={b.id} className="relative flex flex-col gap-2.5 rounded-admin border border-line bg-white p-4 shadow-flat transition-colors hover:bg-mist">
                <div className="flex items-start gap-3.5">
                  <BlastIcon blast={b} />
                  <div className="min-w-0 flex-1">
                    {/* The whole card opens the blast. */}
                    <Link href={href(b)} className="block break-words text-title text-ink after:absolute after:inset-0 after:rounded-admin focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-offset-[3px] focus-visible:after:outline-violet">{b.title}</Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-ink-soft"><span>{blastType(b)}</span><BlastPills status={b.blastStatus} reusable={b.reusable} /></div>
                  </div>
                </div>
                {error?.id === b.id && <FormError>{error.text}</FormError>}
                <div className="relative z-[1] -ml-2 mt-auto flex items-center gap-1.5 sm:justify-end">{shortcuts(b)}</div>
              </li>
            ))}
          </ul>
        ) : (
          <TableCard>
            <table className="admin-table" aria-label="Blasts">
              <thead>
                <tr>
                  <th scope="col">Blast</th>
                  <th scope="col" className="w-[13%]">Type</th>
                  <th scope="col" className="w-[17%]">Status</th>
                  <th scope="col" className="w-[24%] text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {blasts.map((b) => (
                  <Fragment key={b.id}>
                    {/* The row opens the blast too; its links and buttons do their own thing. */}
                    <tr className="cursor-pointer transition-colors hover:bg-mist" onClick={(e) => { if (!(e.target as Element).closest('a, button')) router.push(href(b)); }}>
                      <th scope="row">
                        <span className="flex items-center gap-3.5">
                          <BlastIcon blast={b} />
                          <Link href={href(b)} className="min-w-0 break-words rounded-sm text-[17px] font-bold leading-[1.35] text-ink underline-offset-4 hover:underline focus-ring">{b.title}</Link>
                        </span>
                      </th>
                      <td className="whitespace-nowrap">{blastType(b)}</td>
                      <td><BlastPills status={b.blastStatus} reusable={b.reusable} /></td>
                      <td><span className="flex items-center justify-end gap-1.5">{shortcuts(b)}</span></td>
                    </tr>
                    {error?.id === b.id && <tr className="bg-mist"><td colSpan={4}><FormError>{error.text}</FormError></td></tr>}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}
    </div>
  );
}
