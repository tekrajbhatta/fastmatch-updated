import { Icon, circleClass, type IconName } from '@/components/Icon';

/** A list of short points, each with its icon in a circle and a thin line above it. */
export default function Points({ items }: { items: { icon: IconName; title: string; body: string }[] }) {
  return (
    <ul className="flex flex-col">
      {items.map(({ icon, title, body }) => (
        <li key={title} className="flex items-start gap-4 border-t border-line py-4">
          <span className={`flex h-11 w-11 flex-none items-center justify-center rounded-full ${circleClass(icon)}`}><Icon name={icon} size={26} /></span>
          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="text-[19px] font-extrabold leading-[1.25] tracking-[-0.006em] text-ink">{title}</h3>
            <p className="leading-[1.55] text-ink-soft">{body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
