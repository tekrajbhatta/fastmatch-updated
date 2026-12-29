/**
 * An event's date as a small tear-off calendar: weekday, day, month. Say the
 * date in words beside it: this one is hidden from screen readers. Lilac in a
 * list, lime where it stands out; `large` on the booked-in ticket.
 */
export default function DateTile({ weekday, day, month, tone = 'lime', large = false }: {
  weekday: string; day: string; month: string; tone?: 'lime' | 'lilac'; large?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex h-[78px] w-[66px] flex-none flex-col items-center justify-center gap-0.5 rounded-tile text-base font-extrabold uppercase leading-[1.05] tracking-[0.04em] text-plum ${
        tone === 'lime' ? 'bg-lime' : 'bg-lilac'
      } ${large ? 'md:h-[90px] md:w-[76px]' : ''}`}
    >
      <span>{weekday}</span>
      <span className={`text-[28px] leading-none tracking-[-0.03em] ${large ? 'md:text-[32px]' : ''}`}>{day}</span>
      <span>{month}</span>
    </div>
  );
}
