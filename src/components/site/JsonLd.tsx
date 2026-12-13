import { jsonLdText } from '@/lib/seo';

/** Structured data for search engines (src/lib/seo.ts). Shows nothing on the page. */
export default function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />;
}
