/** An event's date as a small tear-off calendar: weekday, day, month. Say the date in words beside it: this one is hidden from screen readers. */
export default function DateTile({ weekday, day, month }: { weekday: string; day: string; month: string }) {
  return (
    <div aria-hidden="true" className="flex h-[78px] w-[66px] flex-none flex-col items-center justify-center gap-0.5 rounded-tile bg-lime text-base font-extrabold uppercase leading-[1.05] tracking-[0.04em] text-plum">
      <span>{weekday}</span>
      <span className="text-[28px] leading-none tracking-[-0.03em]">{day}</span>
      <span>{month}</span>
    </div>
  );
}
