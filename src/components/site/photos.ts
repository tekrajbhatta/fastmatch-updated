/** The photos beside the forms (SplitLayout's `photo`): one for members logging in, one for people joining. */
export const LOGIN_PHOTO = {
  src: '/photos/hero-speed-dating-row.jpg',
  alt: 'A man and a woman smiling at each other across a candlelit bar table, with more pairs talking in a row behind them',
  focus: 'object-[50%_30%]',
};
export const JOIN_PHOTO = {
  src: '/photos/gallery-friends-laughing.jpg',
  alt: 'A woman and a man laughing over drinks and a candle',
  focus: 'object-[50%_22%]',
};
/** The same, for a page with a short form: the room for the photo is low there, and their faces are near its top. */
export const JOIN_PHOTO_LOW = { ...JOIN_PHOTO, focus: 'object-[50%_7%]' };
