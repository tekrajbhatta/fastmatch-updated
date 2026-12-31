# Colour update progress

Red main buttons and the new logo, on every page and for every role. The rules are in `CLAUDE.md` under "Redesign", "Colours". Work on the branch `red-accent`, one commit per batch, never pushed.

**Now:** batch 1 is done. Next is batch 2.

## Batches

- [x] **0. Plan.** Approved on 31 December 2026.
- [x] **1. The shared parts.** The colour list, every button on every page, fields, errors, pop-ups, shadows, header, phone menu, footer, and the soft light behind page titles and form pages. The logo and favicon went live on 31 December, before this branch.
- [ ] **2. Visitor pages.**
  - Homepage: "face to face." in red. No light at the top or in the plum band. Step cards plain white (edge `line`, drawings #F1EBF6, no shadow under the icons). Number tiles blush.
  - Hearts: homepage "Get your matches", "Mutual matches only" and the three couples' quotes, event page "Your matches", How speed dating works step 5, the note on Log In.
  - How speed dating works: step cards without the lilac wash.
  - Then delete `glow-hero` and `glow-step` from `tailwind.config.ts`.
- [ ] **3. Member pages.** My Match History: hearts and rows of date matches. Check-in: the answers in the list and in the rating pop-up.
- [ ] **4. Admin pages,** for Gil and for franchisees. Hearts: Members "Total matches", one member's "Date match", Manage Event "Matches and choices", the Matches and choices page, Reports "Match rate".
- [ ] **5. The Ad Maker's pictures.** Kit: `docs/ad-maker.md`.
- [ ] **6. Clean-up.** The searches in part 8 of the kit's `docs/colour-update.md`, every page once more, the final list.
- [ ] **7. The emails** (the user's answer 2): the new logo and a red main button.

## The user's answers (31 December 2026)

1. Four solid violet buttons that weren't on the list stay violet: "Bookings" on the dashboard, "Make an ad", "Use for this event", and "Check in" on the bookings list.
2. After batch 6 the emails change too: "update everything with currently used logo across the site and also main CTA in red".
3. No "before" pictures. Apply the changes directly, with the same pattern on every page, also the ones that aren't in the design kit.

## Buttons

`variant` is the look in `src/components/site/button.tsx`. In the admin, `ghost` is the outline.

| Look | Which |
|---|---|
| **Red** (`primary`, the default) | The main action of every page, form, card, tab and pop-up. On plum (`onDark`): Find your night, Check in, Choose your matches |
| **Violet** (`helper`) | Sign Up in the header (its own classes), Apply filters, Reset filters, Generate report, Send test email, Send test SMS, Open, Use for this event, Bookings on the dashboard, Make an ad, Check in on the bookings list |
| **Outlined** (`secondary`, `ghost`, `light` on plum) | As before |
| **Rust outline** (`danger`) | Cancel event, Finish cancelling, Delete event, Delete selected, Delete member, Delete promotion, Delete franchisee, Cancel (a blast that's sending), Remove link, and the answers to questions that open in the page itself: "Yes, cancel and refund", "Yes, delete it", "Yes, delete" and "Yes" (a series) |
| **Solid rust** (`dangerSolid`) | Only the last button of a pop-up: "Yes, delete", "Yes, delete permanently", "Yes, cancel the send", Stop re-using |
| **Rust words** (`wordButtonClass(true)`) | Delete in tables and on ads, Remove photo, logo or image, Remove (a saved filter on a blast's Send tab) |

Decisions:

- A page or an empty list with one single button gets a red one, also when it only opens another page (Go to My Match History, View bookings).
- My Account and Finish setting up show up to three things to do. Each has its own box, so each keeps its own main button.
- A small question inside a form (Replace the venue's details, Add link) works like a pop-up: a red answer and an outlined Cancel.
- "Cancelled" labels, a bounced email address and a loss in Reports are rust, like the errors.

## Hearts that mean a match

| Where | New look |
|---|---|
| Homepage "Get your matches" and "Mutual matches only", event page, How speed dating works, Log In, Members "Total matches", Reports "Match rate" | White on a red circle: `bg-match text-white` |
| Homepage quotes, My Match History, "Date" in the check-in list, one member's "Date match", Manage Event, Matches and choices | Red on blush: `bg-blush text-match` |

Friend matches stay lime, "No" stays grey.

## What colours alone can't do

- The rating pop-up has a round dot beside Date, Friend and No, and no icons. Only its colours change: Date red on blush, Friend lime, No grey.
- Not on the site, though the kit's list has them: Schedule blast, a Search button, a Refund button, Cancel booking (members email Gil; staff choose "Cancelled" in a list), Reply in Member Feedback.
- "Pay" is on Stripe's own page. Its colour is set in Stripe.
- Pop-ups say "Yes, delete", where the kit prefers "Delete ad". That's text, so it stays.
- No page has the look from before the redesign.

## After going live (the user)

- Stripe, Settings, Branding: the button colour, #D6293F.
- Social Ads: open each saved ad and press Save, or its small picture keeps the old colours and logo. Pictures already posted don't change.
- The files in `fastmatch-redesign/logo-final/for-other-sites` have the logo of 30 December. New ones are needed before the logo goes to Stripe, Google, Facebook and the rest.

## Shared pieces, new in this update

| Piece | Where |
|---|---|
| `cta`, `match`, `blush`, and rust in `error` | `SITE_PALETTE` in `src/lib/brand.ts` |
| The emails' own colours | `EMAIL_PALETTE`, same file |
| Shadows `ticket` (plum tickets) and `bar` (the bar at the bottom of the screen) | `tailwind.config.ts` |
| Did only colours change? | `same-place.cjs` in the test tools: every element's place, words, letters and colours, against the version before |
| Does every button have the right colour, in every state? | `button-looks.cjs` in the test tools |

## Seen on the way

- The year in the footer is written by the server, on Sydney's clock, and again in the browser. For a few hours at New Year a visitor in Perth gets another year there, and React draws the page once more (error 418). Harmless, and not a colour: left as it is.

## Log

**Batch 1, 31 December 2026.** Every main button is red, with one change in `button.tsx`. The violet ones, the rust ones in pop-ups and "Remove" on a blast's Send tab got their own `variant`. The Ad Maker's page has the same in its own styles; its pictures wait for batch 5. Errors are rust everywhere, shadows are grey, and the light behind page titles, form pages, plum tickets and "no photo" boxes is gone.

Compared with the live version by script, at 390, 768 and 1440 px, for visitors, members, Gil and a franchisee: 279 pages and 43,446 elements. Nothing moved and no word changed (only a test member's visit counter went up); every change of colour is one from the plan. 95 emails made with the old and the new code are the same, letter for letter. Every form, filter, menu and pop-up was used, with made-up answers and for real in the private database, and the look of every button the admin's checks saw, 270 by name, was read in every state. All 910 unit tests, types, lint and the build pass. Not one check failed because of this change. Two only failed because Sydney had just gone into 2027 (dates "today" on the dashboard, and the year above): run `dash-use.cjs S` again in batch 4. Pictures: `fastmatch-redesign/screenshots/batch-red-1/index.html`.
