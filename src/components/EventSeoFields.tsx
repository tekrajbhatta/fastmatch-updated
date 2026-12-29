import SeoInputs, { type SeoForm } from '@/components/SeoInputs';
import { autoEventSeo } from '@/lib/seo';
import { fromDateTimeLocalValue } from '@/lib/datetime';
import { timeZoneForCity } from '@/lib/timezone';

/** The event form's "SEO" section (New event and Edit event): what Google shows for the event's page. */
export default function EventSeoFields({ form, onChange, names, errors }: {
  form: SeoForm & { ageMin: string | number; ageMax: string | number; startsAt: string; cost: string | number; offering: string };
  onChange: (patch: Partial<SeoForm>) => void;
  names: { theme?: string; city?: string; venue?: { name: string; address?: string | null } };
  errors: Record<string, string | undefined>;
}) {
  // The wording blank boxes get, from the form as it stands (once it's filled in far enough).
  const startsAt = form.startsAt && names.city ? fromDateTimeLocalValue(form.startsAt, timeZoneForCity(names.city)) : '';
  const blank = names.theme && names.city && names.venue && startsAt && form.ageMin && form.ageMax && String(form.cost).trim() !== ''
    ? autoEventSeo({ theme: { name: names.theme }, city: { name: names.city }, venue: names.venue, ageMin: Number(form.ageMin), ageMax: Number(form.ageMax), startsAt, cost: form.cost, offering: form.offering })
    : undefined;
  return (
    <fieldset className="mb-5 min-w-0 rounded-admin border border-line bg-mist p-5 pb-1">
      <legend className="sr-only">SEO</legend>
      <p className="text-title text-ink">SEO</p>
      <p className="mb-4 mt-0.5 leading-[1.45] text-ink-soft">How this event&apos;s page shows in Google. Leave a box blank to use the wording made from the event&apos;s details (shown in grey).</p>
      <SeoInputs value={form} onChange={onChange} blank={blank} errors={errors} wide />
    </fieldset>
  );
}
