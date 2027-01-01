/**
 * The photos beside the forms (SplitLayout's `photo`). One for members logging in, one for people joining.
 * Every photo on the site is from FastMatch's own events, never a stock photo (Gil, 1 January 2027).
 */
export const LOGIN_PHOTO = {
  src: '/photos/hero-pairs-at-long-tables.jpg',
  alt: 'A man and a woman smiling at each other across a white table, with more pairs talking in rows behind them',
  focus: 'object-[50%_30%]',
};
export const JOIN_PHOTO = {
  src: '/photos/event-pair-laughing.jpg',
  alt: 'A man and a woman laughing together across a table',
  focus: 'object-[50%_20%]',
};
/** Members' pages: Feedback, and Tell A Friend. */
export const FEEDBACK_PHOTO = {
  src: '/photos/event-pairs-long-table.jpg',
  alt: 'Men and women talking across a long table in front of a red wall',
  focus: 'object-[50%_30%]',
  low: true,
};
export const FRIENDS_PHOTO = {
  src: '/photos/event-pair-shaking-hands.jpg',
  alt: 'A man and a woman laughing and shaking hands across a small round table',
  focus: 'object-[50%_33%]',
  low: true,
};
