'use client';

import { Fragment, useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import QRCode from 'qrcode';
import { Button, BackLink, TitleRow } from '@/components/ui';
import { Notice } from '@/components/site/form';
import { SITE_PALETTE } from '@/lib/brand';

export default function CheckinQrPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [eventName, setEventName] = useState('');
  const [checkinUrl, setCheckinUrl] = useState('');
  // No check-in or matches at this event (a day at the races, say): no code to show.
  const [noCheckIn, setNoCheckIn] = useState(false);

  useEffect(() => {
    const url = `${window.location.origin}/events/${eventId}/checkin`;
    setCheckinUrl(url);
    QRCode.toDataURL(url, { width: 960, margin: 2, color: { dark: SITE_PALETTE.plum, light: '#FFFFFF' } }).then(setQrDataUrl);
    // Without the event's name the code still works.
    fetch(`/api/admin/events/${eventId}`).then((r) => (r.ok ? r.json() : null)).then((e: { name: string; ratingAudience?: string } | null) => {
      if (e) { setEventName(e.name); setNoCheckIn(e.ratingAudience === 'NO_MATCHES'); }
    }).catch(() => {});
  }, [eventId]);

  return (
    <div className="flex flex-col gap-6">
      {/* Only the poster is printed. */}
      <div className="flex flex-col gap-6 print:hidden">
        <BackLink href={`/admin/events/${eventId}`} className="!-mb-2.5">Back to event</BackLink>
        <TitleRow
          title="Check-in QR code"
          help="Display on a tablet or print this page. It's one shared code for the whole event; attendees are identified from their own login."
        >
          {!noCheckIn && <Button type="button" onClick={() => window.print()}>Print this page</Button>}
        </TitleRow>
      </div>

      {noCheckIn ? (
        <Notice><strong className="text-ink">{eventName}</strong> has no check-in or matches, so there&apos;s no check-in QR code to display.</Notice>
      ) : (
        <div className="mx-auto flex w-full max-w-[600px] flex-col items-center gap-5 rounded-card border border-line bg-white p-6 text-center shadow-card sm:p-10 print:max-w-none print:gap-8 print:border-none print:p-0 print:shadow-none">
          <Image src="/brand/fastmatch-logo.svg" alt="FastMatch" width={416} height={128} priority className="h-auto w-[190px] print:w-[260px]" />
          <div className="flex flex-col gap-1">
            <h2 className="text-panel text-balance break-words text-ink print:text-[40px]">{eventName}</h2>
            <p className="hidden text-[26px] text-ink-soft print:block">Check-in QR code</p>
          </div>
          {/* Room for it from the start, so nothing moves when it's drawn. */}
          <div className="aspect-square w-full max-w-[480px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {qrDataUrl && <img src={qrDataUrl} alt="Check-in QR code" width={960} height={960} className="h-auto w-full" />}
          </div>
          {/* For typing in by hand: too long for one line, it breaks before a slash. */}
          <p className="leading-[1.45] text-ink-soft [overflow-wrap:anywhere]">
            {checkinUrl.split('/').map((part, i) => <Fragment key={i}>{i > 2 && <wbr />}{i > 0 && '/'}{part}</Fragment>)}
          </p>
        </div>
      )}
    </div>
  );
}
