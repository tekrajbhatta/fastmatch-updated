/**
 * The photos beside the forms (SplitLayout's `photo`). One for members logging in, one for people joining.
 * Every photo on the site is from FastMatch's own events, never a stock photo (Gil, 1 January 2027).
 */
export const LOGIN_PHOTO = {
  src: '/photos/event-pair-red-candle.jpg',
  alt: 'A man in a denim shirt and a blonde woman leaning towards each other over drinks and a candle',
  focus: 'object-[20%_15%]',
};
export const JOIN_PHOTO = {
  src: '/photos/event-pair-laughing-blonde.jpg',
  alt: 'A blonde woman laughing with a man across a table, with more pairs talking behind them',
  focus: 'object-[70%_15%]',
};
/** On /login and /register themselves (the user, 2 January 2027). The pages around them keep the two above. */
export const LOGIN_PAGE_PHOTO = {
  src: '/photos/event-pair-blue-tie.jpg',
  alt: 'A man in a blue tie and a blonde woman smiling at each other across a table, with more pairs talking behind them',
  focus: 'object-[50%_30%]',
};
export const REGISTER_PAGE_PHOTO = {
  src: '/photos/event-pair-red-hair.jpg',
  alt: 'A man in a black shirt leaning in to talk to a smiling woman with red hair, with a beer on the table',
  focus: 'object-[50%_35%]',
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
