import { Icon, circleClass, type IconName } from '@/components/Icon';

export interface Point { icon: IconName; title: string; body: string }

/** A list of short points, each with its icon in a circle and a thin line above it. `wide`: two beside each other where there's room. */
export default function Points({ items, wide = false }: { items: Point[]; wide?: boolean }) {
  return (
    <ul className={wide ? 'grid md:grid-cols-2 md:gap-x-[clamp(24px,3vw,48px)]' : 'flex flex-col'}>
      {items.map(({ icon, title, body }) => (
        <li key={title} className="flex items-start gap-4 border-t border-line py-4">
          <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${circleClass(icon)}`}><Icon name={icon} size={26} /></span>
          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="text-title text-ink">{title}</h3>
            <p className="leading-[1.55] text-ink-soft">{body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
