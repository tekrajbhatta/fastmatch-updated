// The site's icons, from the design kit: a 24px grid, a 2px line with round
// ends, in the colour of the text around them. Decorative: the words beside
// an icon, or an aria-label on its button, say what it means.

const PATHS = {
  alert: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M12 7.5v5.5M12 16v.5',
  'arrow-left': 'M19.5 12h-15M10.5 6l-6 6 6 6',
  'arrow-right': 'M4.5 12h15M13.5 6l6 6-6 6',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4',
  blocked: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M6.2 6.2l11.6 11.6',
  calendar: 'M4 5.5h16v15H4zM4 10h16M8.5 3v4.5M15.5 3v4.5',
  chart: 'M4 20h16M7 20v-7M12 20V5M17 20v-10',
  chat: 'M4 5h16v11.5H12.5L8 20.5v-4H4z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  'chevron-down': 'M6 9.5l6 6 6-6',
  'chevron-right': 'M9 5.5l6.5 6.5L9 18.5',
  close: 'M6 6l12 12M18 6L6 18',
  cocktail: 'M4.5 5h15L12 12.5zM12 12.5V20M8 20h8',
  copy: 'M8.5 8.5H20V20H8.5zM15.5 8.5V4H4v11.5h4.5',
  download: 'M12 4v12M6.5 10.5L12 16l5.5-5.5M5 20h14',
  edit: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5',
  eye: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  filters: 'M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9M13 7.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 16.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  globe: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17',
  heart: 'M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.3C19.5 15.4 12 20 12 20z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M14.5 9v0',
  info: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M12 11v5.5M12 7.5v.5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6v0M4.5 12v0M4.5 18v0',
  lock: 'M5 10.5h14v10H5zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5',
  'log-out': 'M10 4H5v16h5M14.5 8l4.5 4-4.5 4M9.5 12H19',
  mail: 'M3.5 5.5h17v13h-17zM4 6.5l8 6.5 8-6.5',
  menu: 'M4 7h16M4 12h16M4 17h16',
  minus: 'M5 12h14',
  phone: 'M5 4h4l1.6 4.4-2.3 1.7a12 12 0 0 0 5.6 5.6l1.7-2.3L20 15v4a1.6 1.6 0 0 1-1.7 1.6C10.7 20.2 3.8 13.3 3.4 5.7A1.6 1.6 0 0 1 5 4z',
  pin: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM9.6 10a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0',
  play: 'M7.2 4.7v14.6c0 .9 1 1.4 1.7 1l11.2-7.3c.7-.5.7-1.5 0-2L8.9 3.7c-.7-.4-1.7.1-1.7 1z', // filled, without a line: strokeWidth 0 and fill-current
  plus: 'M12 5v14M5 12h14',
  'pub-beer': 'M6 4.5h9.5V20H6zM15.5 8h2A2.5 2.5 0 0 1 20 10.5v3a2.5 2.5 0 0 1-2.5 2.5h-2M6 9h9.5',
  'qr-code': 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM20 14v0M17.5 20H20v-2.5M14 20v0',
  search: 'M4.5 11a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M16 16l4.5 4.5',
  send: 'M20.5 3.5L3.5 10l6.5 3.5zM20.5 3.5L14 20.5l-4-7',
  'shield-check': 'M12 3l7 3v5.5c0 4.3-3 7.7-7 9.5-4-1.8-7-5.2-7-9.5V6zM8.8 12.2l2.2 2.2 4.2-4.4',
  smile: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M8.5 14.2c.8 1.3 2 2 3.5 2s2.7-.7 3.5-2M9 9.5v.4M15 9.5v.4',
  store: 'M4 10v10h16V10M3 10l2-6h14l2 6zM9.5 20v-5.5h5V20',
  tag: 'M4 4h8l8.5 8.5-8 8L4 12zM8 8v0',
  timer: 'M4.5 13a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M12 13V9M9.5 2.5h5',
  user: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 20.5c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5',
  users: 'M5.5 8.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M15.5 5.3a3.5 3.5 0 0 1 0 6.4M18 14.6c2.1.8 3.5 2.7 3.5 5.4',
} as const;

export type IconName = keyof typeof PATHS;

/** The colours of the solid circle an icon sits in: lime, but red for the heart, which means a match. */
export const circleClass = (name: IconName) => (name === 'heart' ? 'bg-match text-white' : 'bg-lime text-plum');
/** The same for a pale circle: lilac, or blush with a red heart. */
export const paleCircleClass = (name: IconName) => (name === 'heart' ? 'bg-blush text-match' : 'bg-lilac text-violet');

export function Icon({
  name, size = 20, strokeWidth = 2, className = '',
}: {
  name: IconName;
  /** In px. */
  size?: number;
  /** A little more on a small icon, a little less on a large one. */
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-none ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
