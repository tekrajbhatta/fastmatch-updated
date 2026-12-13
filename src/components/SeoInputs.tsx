import { Field, Input } from '@/components/ui';
import { SEO_MAX, type SeoFields } from '@/lib/seo';

export type SeoForm = { [K in keyof SeoFields]: string };

/**
 * The three SEO boxes, on /admin/seo and the event form. Each shows, greyed,
 * the wording used while it's blank.
 */
export default function SeoInputs({ value, onChange, blank, errors = {} }: {
  value: SeoForm;
  onChange: (patch: Partial<SeoForm>) => void;
  /** What a blank box shows in Google instead, once it's known. */
  blank?: SeoForm;
  errors?: Record<string, string | undefined>;
}) {
  // Counted on what will show: the admin's wording, or the built-in one.
  const hint = (k: 'metaTitle' | 'metaDescription', about: number) =>
    <p className="mt-1 text-xs text-ink/50">{(value[k].trim() || blank?.[k] || '').length} characters. Google shows about {about}.</p>;
  return (
    <>
      <Field label="Meta title" error={errors.metaTitle}>
        <Input aria-label="Meta title" maxLength={SEO_MAX.metaTitle} value={value.metaTitle} placeholder={blank?.metaTitle} onChange={(e) => onChange({ metaTitle: e.target.value })} />
        {hint('metaTitle', 60)}
      </Field>
      <Field label="Meta description" error={errors.metaDescription}>
        <textarea aria-label="Meta description" rows={3} maxLength={SEO_MAX.metaDescription} value={value.metaDescription} placeholder={blank?.metaDescription}
          onChange={(e) => onChange({ metaDescription: e.target.value })}
          className="w-full rounded-lg border border-ink/15 bg-white px-3.5 py-2.5 text-base text-ink outline-none focus:border-plum sm:text-sm" />
        {hint('metaDescription', 160)}
      </Field>
      <Field label="Keywords" error={errors.keywords}>
        <Input aria-label="Keywords" maxLength={SEO_MAX.keywords} value={value.keywords} placeholder={blank?.keywords} onChange={(e) => onChange({ keywords: e.target.value })} />
        <p className="mt-1 text-xs text-ink/50">Separated by commas.</p>
      </Field>
    </>
  );
}
