import { Figure } from '@/components/ui';
import { countOf } from '@/lib/plural';

/** How many men and how many women, with a bar of the two under it: Members, and an event's report. */
export default function GenderFigure({ men, women }: { men: number; women: number }) {
  return (
    <Figure
      icon="user"
      value={(
        <span className="flex flex-wrap gap-x-4 text-[20px] leading-[1.44]">
          <span className="inline-flex items-center gap-2 whitespace-nowrap"><span aria-hidden="true" className="h-3 w-3 rounded-full bg-violet" />{countOf(men, 'man', 'men')}</span>
          <span className="inline-flex items-center gap-2 whitespace-nowrap"><span aria-hidden="true" className="h-3 w-3 rounded-full bg-lime" />{countOf(women, 'woman', 'women')}</span>
        </span>
      )}
      label="Gender split"
    >
      {men + women > 0 && (
        <span aria-hidden="true" className="mt-[7px] flex h-[7px] overflow-hidden rounded-full"><span className="bg-violet" style={{ width: `${(100 * men) / (men + women)}%` }} /><span className="flex-1 bg-lime" /></span>
      )}
    </Figure>
  );
}
