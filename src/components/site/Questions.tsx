import type { ReactNode } from 'react';
import { Icon } from '@/components/Icon';

/**
 * Questions with their answers folded away, one open at a time. The
 * browser's own <details>: it works before any script has loaded, and search
 * engines read every answer. (A browser from before 2024 lets more than one
 * stay open.) `name` ties a page's set together. `id` lets a link elsewhere on
 * the page lead to a question (Contact). `heading` is a question's level on
 * the page.
 */
export default function Questions({ name, items, heading: Heading = 'h3' }: {
  name: string;
  items: { question: string; answer: ReactNode; id?: string }[];
  heading?: 'h3' | 'h4';
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {items.map(({ question, answer, id }) => (
        <details key={question} id={id} name={name} className="group rounded-photo border border-line bg-white px-[22px]">
          <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3.5 text-ink transition-colors hover:text-violet focus-ring [&::-webkit-details-marker]:hidden">
            <Heading className="text-[19px] font-extrabold leading-[1.3] tracking-[-0.006em]">{question}</Heading>
            {/* Plus, or minus when it's open: drawn, as a typed + sits a little low in its circle. */}
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-lilac text-plum">
              <Icon name="plus" size={18} strokeWidth={3.6} className="group-open:hidden" />
              <Icon name="minus" size={18} strokeWidth={3.6} className="hidden group-open:block" />
            </span>
          </summary>
          <p className="pb-[22px] pr-[52px] text-base leading-[1.65] text-ink-soft">{answer}</p>
        </details>
      ))}
    </div>
  );
}
