// The name and tagline as the emails, the header and the footer write them,
// and the colours of the website and the emails.

export const BRAND_NAME = "fastmatch";
export const BRAND_TAGLINE = "Connecting People Face to Face";

/**
 * The website's colours, from the approved design (Dec 2026). Tailwind turns
 * them into classes such as bg-cta, text-ink-soft and border-line
 * (tailwind.config.ts). The emails have their own, below.
 *
 * - Red (cta, match) means one of two things: "this is the next step", the
 *   main button, or "it's a match", the heart. Never text, links, prices or
 *   badges.
 * - Violet is the brand: links, small labels, icons, initials, progress bars,
 *   ticks, the focus ring, and the few buttons that help the main one.
 * - Lime is a highlight. It carries plum text, or sits on plum or night.
 *   Never lime text on white, never white text on lime.
 * - Rust (error) is for errors, and for removing or cancelling something, so
 *   nobody takes that for the main button.
 *
 * Every text pair used on the site passes 4.5:1.
 */
export const SITE_PALETTE = {
  plum: "#3E0A63", // plum band, footer, admin menu, selected chips, text on lime
  cta: { DEFAULT: "#D6293F", hover: "#B81530", press: "#971227", "on-plum": "#DD2C42" }, // the main button, with white text
  match: "#D6293F", // the heart that means a match (white on it, or it on blush), and "face to face." on the homepage
  blush: "#FBECEA", // behind that heart, date matches and number tiles
  violet: { DEFAULT: "#5B1A99", hover: "#4A0F7A", press: "#3E0A63" },
  lime: { DEFAULT: "#C2EB4B", soft: "#E8F7C2", tint: "#EFF8D6", pale: "#F6FBE7", edge: "#7E9C1F" }, // tint: a friend match, pale: a row you're booked into, edge: round "Friend" once it's chosen
  lilac: { DEFAULT: "#EFE6FA", deep: "#D9C2FF" }, // soft panels, chips, table headings
  mist: "#F7F3FB", // alternate sections, the admin's background
  night: "#160A24", // badges on photos, behind pop-ups
  ink: { DEFAULT: "#1D1428", soft: "#5A4F66" }, // headings and text, supporting text
  "on-plum": { DEFAULT: "#E9DDF7", soft: "#E3D6F2", faint: "#C9B8DD" }, // text on plum
  field: "#8E829B", // field and chip borders (3.6:1 on white)
  line: "rgba(29, 20, 40, 0.11)", // card borders and dividers
  ring: "rgba(91, 26, 153, 0.22)", // the soft halo around what has the focus
  error: { DEFAULT: "#A33000", soft: "#FBEEE7", hover: "#852700" }, // rust
  moss: "#2F4A00", // text on lime-soft ("Public", "Sent")
  amber: { DEFAULT: "#6B3A00", soft: "#FFE7C2" }, // "Draft", and warnings
  // The admin's rows of events: a pale fill, one step deeper under the mouse, and the edge.
  row: {
    confirmed: { DEFAULT: "#F4EDFC", hover: "#EADFF9", edge: "#5B1A99" },
    unconfirmed: { DEFAULT: "#FFF3E0", hover: "#FFE9C9", edge: "#D97A00" },
    upcoming: { DEFAULT: "#F8FCEC", hover: "#EFF8D6", edge: "#A9D12F" },
    inactive: { DEFAULT: "#F1EDF5", hover: "#E8E1EE", edge: "#8E829B" },
    past: { DEFAULT: "#FFFFFF", hover: "#F7F3FB", edge: "#D5CDDF" },
  },
};

/**
 * The emails' own colours, written into each tag (src/lib/emails), since mail
 * programs don't know classes. Apart from the website's, so a change there
 * never changes an email.
 */
export const EMAIL_PALETTE = {
  plum: "#3E0A63",
  cta: "#D6293F", // the main button, with white text
  violet: { DEFAULT: "#5B1A99" },
  lime: { DEFAULT: "#C2EB4B", tint: "#EFF8D6" },
  lilac: { DEFAULT: "#EFE6FA" },
  mist: "#F7F3FB",
  ink: { DEFAULT: "#1D1428", soft: "#5A4F66" },
  "on-plum": { faint: "#C9B8DD" },
  moss: "#2F4A00",
};
