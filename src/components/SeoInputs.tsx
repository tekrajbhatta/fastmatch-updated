import { Field, Input, Textarea } from '@/components/ui';
import { SEO_MAX, type SeoFields } from '@/lib/seo';

export type SeoForm = { [K in keyof SeoFields]: string };

/**
 * The three SEO boxes, on /admin/seo and the event form. Each shows, greyed,
 * the wording used while it's blank.
 */
export default function SeoInputs({ value, onChange, blank, errors = {}, wide = false }: {
  value: SeoForm;
  onChange: (patch: Partial<SeoForm>) => void;
  /** What a blank box shows in Google instead, once it's known. */
  blank?: SeoForm;
  errors?: Record<string, string | undefined>;
  /** There's room for two columns: the title over the keywords, the description beside them. */
  wide?: boolean;
}) {
  // Counted on what will show: the admin's wording, or the built-in one.
  const hint = (k: 'metaTitle' | 'metaDescription', about: number) =>
    <p className="mt-2 leading-[1.45] text-ink-soft">{(value[k].trim() || blank?.[k] || '').length} characters. Google shows about {about}.</p>;
  return (
    <div className={wide ? 'grid gap-x-4 lg:grid-cols-2' : ''}>
      <Field label="Meta title" error={errors.metaTitle}>
        <Input aria-label="Meta title" maxLength={SEO_MAX.metaTitle} value={value.metaTitle} placeholder={blank?.metaTitle} onChange={(e) => onChange({ metaTitle: e.target.value })} />
        {hint('metaTitle', 60)}
      </Field>
      <Field label="Meta description" error={errors.metaDescription} className={wide ? 'lg:col-start-2 lg:row-span-2 lg:row-start-1' : ''}>
        <Textarea aria-label="Meta description" rows={4} maxLength={SEO_MAX.metaDescription} value={value.metaDescription} placeholder={blank?.metaDescription}
          onChange={(e) => onChange({ metaDescription: e.target.value })} />
        {hint('metaDescription', 160)}
      </Field>
      <Field label="Keywords" error={errors.keywords}>
        <Input aria-label="Keywords" maxLength={SEO_MAX.keywords} value={value.keywords} placeholder={blank?.keywords} onChange={(e) => onChange({ keywords: e.target.value })} />
        <p className="mt-2 leading-[1.45] text-ink-soft">Separated by commas.</p>
      </Field>
    </div>
  );
}
