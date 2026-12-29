// The name and tagline as the emails, the header and the footer write them,
// and the colours of the website and the emails.

export const BRAND_NAME = "fastmatch";
export const BRAND_TAGLINE = "Connecting People Face to Face";

/**
 * The website's colours, from the approved design (Dec 2026). Tailwind turns
 * them into classes such as bg-violet, text-ink-soft and border-line
 * (tailwind.config.ts). The emails use the same values, written into each
 * tag (src/lib/emails/layout.ts), since mail programs don't know classes.
 *
 * - Violet does the work on white: buttons, links, small labels.
 * - Lime is a highlight. It carries plum text, or sits on plum or night.
 *   Never lime text on white, never white text on lime.
 * - Red is only for errors, and for removing or cancelling something.
 *
 * Every text pair used on the site passes 4.5:1.
 */
export const SITE_PALETTE = {
  plum: "#3E0A63", // plum band, footer, admin menu, selected chips, text on lime
  violet: { DEFAULT: "#5B1A99", hover: "#4A0F7A", press: "#3E0A63" },
  lime: { DEFAULT: "#C2EB4B", hover: "#D4F27A", press: "#A9D12F", soft: "#E8F7C2", tint: "#EFF8D6", pale: "#F6FBE7" }, // tint: a friend match, pale: a row you're booked into
  lilac: { DEFAULT: "#EFE6FA", deep: "#D9C2FF" }, // soft panels, chips, table headings
  mist: "#F7F3FB", // alternate sections, the admin's background
  night: "#160A24", // badges on photos, behind pop-ups
  ink: { DEFAULT: "#1D1428", soft: "#5A4F66" }, // headings and text, supporting text
  "on-plum": { DEFAULT: "#E9DDF7", soft: "#E3D6F2", faint: "#C9B8DD" }, // text on plum
  field: "#8E829B", // field and chip borders (3.6:1 on white)
  line: "rgba(29, 20, 40, 0.11)", // card borders and dividers
  ring: "rgba(91, 26, 153, 0.22)", // the soft halo around what has the focus
  error: { DEFAULT: "#B3261E", soft: "#FDECEA" },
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
