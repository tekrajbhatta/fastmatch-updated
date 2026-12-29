'use client';

import RichTextEditor from '@/components/RichTextEditor';
import { Field, Input, Textarea, Tick } from '@/components/ui';
import PhotoUploadField from '@/components/PhotoUploadField';
import VenuePickerField from '@/components/VenuePickerField';
import BookNowEventField from '@/components/BookNowEventField';
import SmsCounter from '@/components/SmsCounter';
import ExcludeBookedField from '@/components/ExcludeBookedField';

export interface BlastContent {
  sendEmail: boolean;
  sendSms: boolean;
  subject: string;
  heading: string;
  freeText: string;
  eventDetailsText: string;
  bookingLink: string;
  photoUrl: string;
  venueLogoUrl: string;
  smsBody: string;
  ignorePreference: boolean;
  excludeBooked: boolean;
  excludeBookedEventId: string | null;
}

/** A blast from the API, as the editable form expects it (nulls → ''). */
export function blastContentFrom(c: Record<string, any>): BlastContent {
  return {
    sendEmail: !!c.sendEmail, sendSms: !!c.sendSms,
    subject: c.subject ?? '', heading: c.heading ?? '', freeText: c.freeText ?? '',
    eventDetailsText: c.eventDetailsText ?? '', bookingLink: c.bookingLink ?? '', photoUrl: c.photoUrl ?? '',
    venueLogoUrl: c.venueLogoUrl ?? '',
    smsBody: c.smsBody ?? '', ignorePreference: !!c.ignorePreference,
    excludeBooked: !!c.excludeBooked, excludeBookedEventId: c.excludeBookedEventId ?? null,
  };
}

/**
 * A blast's content and channels, the same on Create blast, Edit blast and
 * "Blast filtered members". The email's words are at the left, what goes with
 * them at the right; one column where the form is narrower.
 */
export default function BlastFields({ value, onChange }: { value: BlastContent; onChange: (patch: Partial<BlastContent>) => void }) {
  return (
    <>
      <div className={PART}>
        <Tick checked={value.sendEmail} onChange={(e) => onChange({ sendEmail: e.target.checked })} label="Send Email" />
        {value.sendEmail && (
          <div className={`mt-3 ${COLUMNS}`}>
            <div className="min-w-0">
              <Field label="Email subject"><Input required value={value.subject} onChange={(e) => onChange({ subject: e.target.value })} /></Field>
              {/* Editors, not text boxes (Gil): bold, colour, highlight, size and
                  links. Enter starts a new line, as in the email. */}
              <Field label="Heading">
                <RichTextEditor kind="heading" label="Heading" value={value.heading} onChange={(heading) => onChange({ heading })} />
              </Field>
              <Field label="Free text">
                <RichTextEditor kind="text" label="Free text" value={value.freeText} onChange={(freeText) => onChange({ freeText })} />
              </Field>
              <Field label="Event details">
                <Textarea rows={4} value={value.eventDetailsText} onChange={(e) => onChange({ eventDetailsText: e.target.value })} />
              </Field>
            </div>
            <div className="min-w-0">
              <VenuePickerField current={value} onApply={(patch) => onChange(patch)} />
              <div className="grid gap-x-4 [grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr))]">
                <PhotoUploadField value={value.photoUrl} onChange={(url) => onChange({ photoUrl: url })} />
                <PhotoUploadField label="Venue logo" value={value.venueLogoUrl} onChange={(url) => onChange({ venueLogoUrl: url })}
                  hint="Optional. Shown under the event details. Filled in from the venue." />
              </div>
              <BookNowEventField bookingLink={value.bookingLink} subject={value.subject} heading={value.heading} eventDetailsText={value.eventDetailsText} onApply={(patch) => onChange(patch)} />
              <Field label="Booking link"><Input value={value.bookingLink} onChange={(e) => onChange({ bookingLink: e.target.value })} /></Field>
            </div>
          </div>
        )}
      </div>

      <div className={PART}>
        <Tick checked={value.sendSms} onChange={(e) => onChange({ sendSms: e.target.checked })} label="Send SMS" />
        {value.sendSms && (
          <div className={`mt-3 pb-4 ${COLUMNS}`}>
            <div className="min-w-0">
              <Field label="SMS message" className="!mb-2">
                <Textarea rows={3} required value={value.smsBody} onChange={(e) => onChange({ smsBody: e.target.value })} />
              </Field>
              <SmsCounter body={value.smsBody} />
            </div>
            {/* Keeps it as wide as the boxes above. */}
            <span />
          </div>
        )}
      </div>

      <div className={`${PART} ${COLUMNS} gap-y-3`}>
        <Tick checked={value.ignorePreference} onChange={(e) => onChange({ ignorePreference: e.target.checked })}
          label="Ignore preference (overrides each member's contact setting)"
          hint="Also sends to members who chose not to be contacted this way (email or text). Never to members who unsubscribed from event news and offers, and never to an email address or mobile that isn’t confirmed, or an email address that bounced." />
        <ExcludeBookedField excludeBooked={value.excludeBooked} eventId={value.excludeBookedEventId} onChange={onChange} />
      </div>
    </>
  );
}

const PART = 'border-t border-line py-3';
/** Two columns where each has the room, whatever the screen: this form also sits beside a preview. */
const COLUMNS = 'grid items-start gap-x-11 [grid-template-columns:repeat(auto-fit,minmax(min(400px,100%),1fr))]';
