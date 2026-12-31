// A text box, drop-down or text area, the same on the member-facing site
// (components/site/form.tsx) and in admin (components/ui.tsx). In a file of
// its own, with no 'use client', so both can use it from either side.
//
// Hover turns the edge to ink; focus to violet with a soft halo; an error
// (aria-invalid) to rust. The text is 16px everywhere: an iPhone zooms the
// whole page in when a box with smaller text is tapped.
export const CONTROL =
  'w-full min-w-0 rounded-field border-[1.5px] border-field bg-white text-base text-ink transition-[border-color,box-shadow] ' +
  'hover:border-ink focus:border-violet focus:outline-none focus:ring-4 focus:ring-ring ' +
  'aria-[invalid=true]:border-error aria-[invalid=true]:focus:border-violet ' +
  'disabled:cursor-not-allowed disabled:border-dashed disabled:border-field disabled:bg-mist disabled:text-ink-soft';

/** For a <select>, with CONTROL: the violet arrow in place of the browser's own. */
export const SELECT = 'cursor-pointer appearance-none bg-chevron bg-[length:20px_20px] bg-[position:right_16px_center] bg-no-repeat pl-4 pr-[46px]';
