'use client';

import { useState } from 'react';
import { Field } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Spinner } from '@/components/Spinner';
import { wordButtonClass } from '@/components/site/button';
import { NETWORK_ERROR } from '@/lib/networkError';

/**
 * Photo picker for a blast, shared by the create and edit screens so the two
 * can't drift apart — the upload rules (what's accepted, how it's resized,
 * what the error says) live in one place.
 *
 * The file is uploaded as soon as it's chosen rather than held until save:
 * the server re-encodes and resizes it, so the URL it hands back is what
 * actually goes in the email, and the admin sees the real thing before
 * committing to it. The parent only ever stores that URL.
 */
export default function PhotoUploadField({
  value,
  onChange,
  hint = 'Optional. Resized automatically to fit the email.',
  label = 'Photo',
  wide = false,
}: {
  value: string;
  onChange: (url: string) => void;
  /** Shown under an empty picker. Blasts and events size their images
      differently, so each screen says what its own photo is for. */
  hint?: string;
  /** Field label — venues have two of these (logo and image). */
  label?: string;
  /** The photo as large as an event's page shows it (16:10), not as a small square. */
  wide?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    setUploading(true);
    const body = new FormData();
    body.append('file', file);
    const res = await fetch('/api/admin/uploads', { method: 'POST', body }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setUploading(false);
    if (!res) { setError(NETWORK_ERROR); return; }
    if (!res.ok) {
      setError(typeof data.error === 'string' ? data.error : 'That image could not be uploaded.');
      return;
    }
    onChange(data.url);
  }

  return (
    <Field label={label}>
      {value ? (
        <div className={wide ? 'flex flex-col items-start gap-1' : 'flex flex-wrap items-center gap-x-2 gap-y-1'}>
          {/* Plain <img>, not next/image: this is a runtime-uploaded file
              served from outside public/, so there is nothing for the image
              optimiser to know about at build time. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {/* Logos are shown whole on white; photos are cropped to fill. */}
          <img src={value} alt="" className={`rounded-tile ${wide ? 'aspect-[16/10] w-full max-w-[360px]' : 'h-24 w-24'} ${/logo/i.test(label) ? 'border border-line bg-white object-contain p-1' : 'object-cover'}`} />
          <button
            type="button"
            onClick={() => { onChange(''); setError(null); }}
            className={`${wordButtonClass(true)} ${wide ? '!px-0' : ''}`}
          >
            Remove {label.toLowerCase()}
          </button>
        </div>
      ) : (
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          className="w-full cursor-pointer rounded-full text-base text-ink-soft focus-ring file:mr-3 file:h-11 file:cursor-pointer file:rounded-full file:border-[1.5px] file:border-solid file:border-ink file:bg-white file:px-[18px] file:text-base file:font-bold file:text-ink hover:file:bg-lilac disabled:cursor-not-allowed"
        />
      )}
      {uploading && <p role="status" className="mt-2 flex items-center gap-2 text-base text-ink-soft"><Spinner className="h-4 w-4 text-violet" />Uploading and optimising…</p>}
      {error && (
        <p className="mt-2 flex items-start gap-1.5 text-base font-semibold leading-[1.3] text-error">
          <Icon name="alert" size={16} className="mt-0.5" />
          <span>{error}</span>
        </p>
      )}
      {!value && !uploading && !error && (
        <p className="mt-2 text-base leading-snug text-ink-soft">{hint}</p>
      )}
    </Field>
  );
}
