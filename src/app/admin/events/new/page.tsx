'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Field, Input, Select, Button, Card, BackLink, Tick, TitleRow, FORM_PANEL } from '@/components/ui';
import EventFields, { type EventForm, type EventVenue } from '@/components/admin/EventFields';
import { linkClass } from '@/components/site/button';
import { FormError } from '@/components/site/form';
import LoadFailed from '@/components/site/LoadFailed';
import { fromDateTimeLocalValue } from '@/lib/datetime';
import { timeZoneForCity } from '@/lib/timezone';
import { NETWORK_ERROR } from '@/lib/networkError';
import { checkNewEvent, eventNumbers, EVENT_NUMBER_FIELDS, CHECK_FIELDS, type EventFieldErrors } from '@/lib/eventInput';
import { useStaff, onlyMine } from '@/components/StaffContext';

interface City { id: string; name: string; }
interface Theme { id: string; name: string; }

export default function NewEventPage() {
  const router = useRouter();
  // A franchisee's events are in their own locations (src/lib/staff.ts).
  const { cities: myCities } = useStaff();
  const [cities, setCities] = useState<City[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [venues, setVenues] = useState<EventVenue[]>([]);
  // The lists to choose from couldn't be loaded: the form is no use without them.
  const [loadFailed, setLoadFailed] = useState(false);
  const [form, setForm] = useState<EventForm>({
    name: '', description: '', photoUrl: '', themeId: '', cityId: '', venueId: '', startsAt: '',
    ageMin: '', ageMax: '', maxMen: '12', maxWomen: '12', cost: '', expenses: '',
    visibility: 'PUBLIC',
    confirmed: false, fastmatchDiscounts: true, groupDiscounts: true,
    ratingAudience: 'OPPOSITE_GENDER',
    offering: 'NONE',
    metaTitle: '', metaDescription: '', keywords: '',
  });
  const [repeatOn, setRepeatOn] = useState(false);
  const [repeat, setRepeat] = useState({ frequency: 'WEEKLY' as 'DAILY' | 'WEEKLY' | 'MONTHLY', interval: '1', endDate: '' });
  const [error, setError] = useState<string | null>(null);
  // What's wrong with each box, shown under it (src/lib/eventInput.ts).
  const [fieldErrors, setFieldErrors] = useState<EventFieldErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const failed = () => setLoadFailed(true);
    fetch('/api/cities').then((r) => r.json()).then((all: City[]) => {
      const data = onlyMine(all, myCities);
      setCities(data);
      if (data.length) setForm((f) => ({ ...f, cityId: data[0].id }));
    }).catch(failed);
    fetch('/api/event-themes').then((r) => r.json()).then((data) => {
      setThemes(data);
      if (data.length) setForm((f) => ({ ...f, themeId: data[0].id }));
    }).catch(failed);
    fetch('/api/admin/venues').then((r) => r.json()).then(setVenues).catch(failed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The start time is typed on the event city's clock, whatever device it's
  // typed on: 7:00 pm for a Perth event means 7:00 pm in Perth.
  const cityName = cities.find((c) => c.id === form.cityId)?.name;

  // Changing the city can strand a venue selection that no longer belongs to
  // it; clear it rather than silently submitting a mismatched pair.
  function handleCityChange(cityId: string) {
    setForm((f) => {
      const stillValid = venues.some((v) => v.id === f.venueId && v.city.id === cityId);
      return { ...f, cityId, venueId: stillValid ? f.venueId : '' };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    // Converted here, in the browser, on the event city's clock. Posting the
    // raw datetime-local string made the SERVER parse it in ITS timezone.
    const startsAt = fromDateTimeLocalValue(form.startsAt, timeZoneForCity(cityName));
    const body = {
      ...form,
      ...eventNumbers(form, [...EVENT_NUMBER_FIELDS]),
      startsAt: startsAt ?? '',
      repeat: repeatOn ? { frequency: repeat.frequency, interval: Number(repeat.interval) || 1, endDate: repeat.endDate } : undefined,
    };
    // The same check the server makes, so each problem shows under its box.
    const checked = checkNewEvent(body);
    if (!checked.ok) { setFieldErrors(checked.fieldErrors); setError(CHECK_FIELDS); return; }
    setSaving(true);
    const res = await fetch('/api/admin/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null);
    // No answer, or not the site's own (it's restarting): it turned for good.
    const data = await res?.json().catch(() => null);
    setSaving(false);
    if (!res || !data) { setError(NETWORK_ERROR); return; }
    if (!res.ok) {
      setFieldErrors(data.fieldErrors ?? {});
      setError(typeof data.error === 'string' ? data.error : 'Please check your details.');
      return;
    }
    // The events list then offers the Ad Maker for it (the first, for a series).
    const first = Array.isArray(data.events) ? data.events[0]?.id : null;
    router.push(first ? `/admin/events?made=${encodeURIComponent(first)}` : '/admin/events');
  }
  const unit = { DAILY: 'days', WEEKLY: 'weeks', MONTHLY: 'months' }[repeat.frequency];

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/admin/events" className="!-mb-2.5">Back to events</BackLink>
      <TitleRow title="New event" help="Event number assigns automatically." />

      {loadFailed ? <Card className="mx-auto w-full max-w-md"><LoadFailed /></Card> : (
        <form onSubmit={handleSubmit} className={FORM_PANEL}>
          <EventFields
            form={form}
            onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
            onCity={handleCityChange}
            themes={themes}
            cities={cities}
            venues={venues}
            cityName={cityName}
            errors={fieldErrors}
            examples
            // Venues are picked from the directory, never typed. Without this
            // note an empty list looks like a bug rather than "you have not
            // added a venue in this city yet".
            venueHelp={(none) => <>{none ? 'No venues in this city yet, so ' : 'Somewhere new? '}<Link href="/admin/venues" className={linkClass}>add a venue</Link> first.</>}
          />

          <fieldset className="mb-5 min-w-0 rounded-admin border border-line bg-mist px-5 py-3">
            <legend className="sr-only">Repeat</legend>
            <Tick checked={repeatOn} onChange={(e) => setRepeatOn(e.target.checked)} label="Repeat this event" />
            {repeatOn && (
              <div className="mt-3 grid gap-x-4 sm:grid-cols-3">
                <Field label="Repeats">
                  <Select value={repeat.frequency} onChange={(e) => setRepeat({ ...repeat, frequency: e.target.value as typeof repeat.frequency })}>
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </Select>
                </Field>
                <Field label={`Every how many ${unit}?`} error={fieldErrors['repeat.interval']}>
                  <Input type="number" min={1} value={repeat.interval} onChange={(e) => setRepeat({ ...repeat, interval: e.target.value })} placeholder="Every N" />
                </Field>
                <Field label="Ends" error={fieldErrors['repeat.endDate']}>
                  <Input type="date" required={repeatOn} value={repeat.endDate} onChange={(e) => setRepeat({ ...repeat, endDate: e.target.value })} />
                </Field>
              </div>
            )}
          </fieldset>

          {error && <FormError className="mb-5">{error}</FormError>}
          <div className="border-t border-line pt-5">
            <Button type="submit" disabled={saving} loading={saving} className="max-sm:w-full">{saving ? 'Creating…' : 'Create event'}</Button>
          </div>
        </form>
      )}
    </div>
  );
}
