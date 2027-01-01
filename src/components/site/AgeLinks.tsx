import { ArrowLink } from '@/components/site/button';
import { AGE_PAGES } from '@/lib/agePages';

/** "Over 20s →" to "Over 60s →", under a list of events: each goes to the page for that age group. */
export default function AgeLinks() {
  return (
    <nav aria-label="Events by age group" className="flex flex-wrap gap-x-3 sm:gap-x-7">
      {AGE_PAGES.map(({ path, label }) => <ArrowLink key={path} href={path} className="text-base">{label}</ArrowLink>)}
    </nav>
  );
}
