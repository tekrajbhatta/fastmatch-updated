'use client';

import type { ReactNode } from 'react';
import { Field, Input, Select, Textarea, Tick } from '@/components/ui';
import EventFlagFields, { type EventFlags } from '@/components/EventFlagFields';
import EventSeoFields from '@/components/EventSeoFields';
import type { SeoForm } from '@/components/SeoInputs';
import PhotoUploadField from '@/components/PhotoUploadField';
import VenueInfoPanel, { venueFillPatch, type VenueDetails } from '@/components/VenueInfoPanel';
import { CLOSED_EVENT_DATE_MESSAGE, type EventFieldErrors } from '@/lib/eventInput';
import { OFFERING_OPTIONS, type EventOffering } from '@/lib/eventOffering';

/** The event form as it's typed: the numbers are still text. */
export interface EventForm extends EventFlags, SeoForm {
  name: string; description: string; photoUrl: string; themeId: string; cityId: string; venueId: string; startsAt: string;
  ageMin: string | number; ageMax: string | number; maxMen: string | number; maxWomen: string | number;
  cost: string | number; expenses: string | number;
  visibility: 'PUBLIC' | 'NOT_PUBLIC';
  offering: EventOffering;
}
interface Choice { id: string; name: string }
export interface EventVenue extends VenueDetails { address: string | null; city: Choice }

/**
 * The boxes of New event and Edit event, so the two always ask for the same
 * things in the same way. Each page keeps its own rules: what a new city
 * does (`onCity`), a start that can't change (`closed`), check-in that has
 * opened (`noMatchesLock`).
 */
export default function EventFields({ form, onChange, onCity, themes, cities, venues, cityName, errors, venueHelp, visibilityHelp, examples = false, closed = false, noMatchesLock }: {
  form: EventForm;
  onChange: (patch: Partial<EventForm>) => void;
  onCity: (cityId: string) => void;
  themes: Choice[];
  /** The ones to choose from. */
  cities: Choice[];
  venues: EventVenue[];
  /** The start time is typed on this city's clock. */
  cityName: string | undefined;
  errors: EventFieldErrors;
  /** Under the list of venues, which holds only the ones in the city. */
  venueHelp: (none: boolean) => ReactNode;
  visibilityHelp?: ReactNode;
  /** Examples in the empty boxes. */
  examples?: boolean;
  /** Matches worked out and sent: its date stays as it is. */
  closed?: boolean;
  noMatchesLock?: { savedNoMatches: boolean } | null;
}) {
  const venuesInCity = venues.filter((v) => v.city.id === form.cityId);
  const venue = venues.find((v) => v.id === form.venueId);
  const example = (text: string) => (examples ? text : undefined);
  return (
    <>
      <div className="grid gap-x-11 lg:grid-cols-[2fr_1.1fr]">
        <div className="min-w-0">
          <div className="grid gap-x-4 sm:grid-cols-[1fr_1.6fr]">
            <Field label="Event type" error={errors.themeId}>
              <Select value={form.themeId} onChange={(e) => onChange({ themeId: e.target.value })}>
                {themes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </Field>
            <Field label="Event name / description" error={errors.name}>
              <Input required value={form.name} onChange={(e) => onChange({ name: e.target.value })} placeholder={example('Ages 28–40, Sydney CBD')} />
            </Field>
          </div>
          <Field label="Event description">
            <Textarea rows={5} value={form.description} onChange={(e) => onChange({ description: e.target.value })} placeholder="Shown to members on the event page, under the photo." />
          </Field>
          {/* Bottom-aligned: the start label names the city's clock, and a
              long city name wraps it onto a second line. One above the other
              on a phone, where the date and time would be cut off. */}
          <div className="grid gap-x-4 sm:grid-cols-[1.25fr_1fr] sm:items-end">
            <Field label={`Start date & time (${cityName ?? 'event city'} time)`} error={errors.startsAt}>
              <Input type="datetime-local" required value={form.startsAt} onChange={(e) => onChange({ startsAt: e.target.value })}
                disabled={closed} title={closed ? CLOSED_EVENT_DATE_MESSAGE : undefined} />
            </Field>
            <Field label="City" error={errors.cityId}>
              <Select value={form.cityId} onChange={(e) => onCity(e.target.value)}>
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
          </div>
          {/* Under both boxes: inside the date's it pushed the city out of line. */}
          {closed && !errors.startsAt && <p className="-mt-2 mb-4 leading-[1.45] text-ink-soft">{CLOSED_EVENT_DATE_MESSAGE}</p>}
          <Field label="Venue" error={errors.venueId}>
            <Select required value={form.venueId} onChange={(e) => {
              const venueId = e.target.value;
              // Pulls the venue's image and description into the event's own EMPTY fields (VenueInfoPanel).
              onChange({ venueId, ...venueFillPatch(form, venues.find((v) => v.id === venueId)) });
            }}>
              <option value="">Select a venue…</option>
              {venuesInCity.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </Select>
            <p className="mt-2 leading-[1.45] text-ink-soft">{venueHelp(venuesInCity.length === 0)}</p>
            <VenueInfoPanel venue={venue} photoUrl={form.photoUrl} description={form.description} onUse={onChange} />
          </Field>
          <div className="grid grid-cols-2 gap-x-4 md:grid-cols-4">
            <Field label="Age min" error={errors.ageMin}><Input type="number" required value={form.ageMin} onChange={(e) => onChange({ ageMin: e.target.value })} placeholder={example('28')} /></Field>
            <Field label="Age max" error={errors.ageMax}><Input type="number" required value={form.ageMax} onChange={(e) => onChange({ ageMax: e.target.value })} placeholder={example('40')} /></Field>
            <Field label="Max men" error={errors.maxMen}><Input type="number" value={form.maxMen} onChange={(e) => onChange({ maxMen: e.target.value })} /></Field>
            <Field label="Max women" error={errors.maxWomen}><Input type="number" value={form.maxWomen} onChange={(e) => onChange({ maxWomen: e.target.value })} /></Field>
          </div>
          <div className="grid gap-x-4 sm:grid-cols-3">
            <Field label="Cost ($)" error={errors.cost}><Input type="number" step="0.01" required value={form.cost} onChange={(e) => onChange({ cost: e.target.value })} placeholder={example('49.00')} /></Field>
            <Field label="Offerings">
              {/* What the price includes, shown to members beside it (src/lib/eventOffering.ts). */}
              <Select value={form.offering} onChange={(e) => onChange({ offering: e.target.value as EventOffering })}>
                {OFFERING_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            </Field>
            <Field label="Expenses ($)" error={errors.expenses}><Input type="number" step="0.01" value={form.expenses} onChange={(e) => onChange({ expenses: e.target.value })} placeholder={example('Optional')} /></Field>
          </div>
        </div>

        <div className="min-w-0">
          <PhotoUploadField value={form.photoUrl} onChange={(photoUrl) => onChange({ photoUrl })} hint="Optional. Shown at the top of the event page." wide />
          <div className="mb-4 flex flex-col gap-3">
            <Tick checked={form.visibility === 'PUBLIC'} onChange={(e) => onChange({ visibility: e.target.checked ? 'PUBLIC' : 'NOT_PUBLIC' })} label="Visible to the public" hint={visibilityHelp} />
            <EventFlagFields value={form} onChange={onChange} noMatchesLock={noMatchesLock} audienceError={errors.ratingAudience} />
          </div>
        </div>
      </div>
      <EventSeoFields form={form} onChange={onChange} errors={errors} names={{ theme: themes.find((t) => t.id === form.themeId)?.name, city: cityName, venue }} />
    </>
  );
}
