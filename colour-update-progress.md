# Colour update progress

Red main buttons and the new logo, on every page and for every role. The rules are in `CLAUDE.md` under "Redesign", "Colours". It was made on the branch `red-accent`, one commit per batch.

**Now:** all seven batches are live since 31 December 2026 (`4344124`). What's left for the user is under "After going live".

**Changed on 1 January 2027 (Gil and the user):** the very old logo and favicon are back, the "fm" letters are gone, and the admin's violet buttons are red again. That replaces the first answer below, the violet row under "Buttons" and the lines about the new logo. See the log in `redesign-progress.md`.

## Batches

- [x] **0. Plan.** Approved on 31 December 2026.
- [x] **1. The shared parts.** The colour list, every button on every page, fields, errors, pop-ups, shadows, header, phone menu, footer, and the soft light behind page titles and form pages. The logo and favicon went live on 31 December, before this branch.
- [x] **2. Visitor pages.** Homepage: "face to face." in red, no light at the top or in the plum band, plain white step cards with fainter drawings, blush number tiles. A red heart at every step or point about matches (homepage, event page, How speed dating works, Log In) and on the couples' quotes. No glow is left in the code. On an event's page a discount code that works gets the site's lime tick.
- [x] **3. Member pages.** My Match History: date matches have a red heart on blush and blush rows. Choosing at an event: once chosen, Date is red on blush, Friend lime, No grey, in the list and in the pop-up. The other member pages had only shared parts, done in batch 1.
- [x] **4. Admin pages,** for Gil and for franchisees. Red hearts at "Total matches" (Members), "Date match" (one member), "Matches and choices" (Manage Event), "Date" (Matches and choices) and "Match rate" (Reports). The buttons, errors and shadows were done in batch 1.
- [x] **5. The Ad Maker's pictures.** Both templates: a red "Book now", flat backgrounds, tickets and offer strips, grey shadows on the light one. The headline's second line is red on the light one, and stays lime on the dark one. The two template buttons show their new colours.
- [x] **6. Clean-up.** The searches in part 8 of the kit's `docs/colour-update.md`, every page once more, also in Safari's engine, and the final list: "Decisions", "What colours alone can't do", "Pages that weren't on the user's list" and "After going live" below.
- [x] **7. The emails** (the user's answer 2). The main button of every email and blast is red, and the logo picture is the new one. Nothing else changed: the "Date matches" box in the results email is still lilac.

## The user's answers (31 December 2026)

1. Four solid violet buttons that weren't on the list stay violet: "Bookings" on the dashboard, "Make an ad", "Use for this event", and "Check in" on the bookings list.
2. After batch 6 the emails change too: "update everything with currently used logo across the site and also main CTA in red".
3. No "before" pictures. Apply the changes directly, with the same pattern on every page, also the ones that aren't in the design kit.

## Buttons

`variant` is the look in `src/components/site/button.tsx`. In the admin, `ghost` is the outline.

| Look | Which |
|---|---|
| **Red** (`primary`, the default) | The main action of every page, form, card, tab and pop-up. On plum (`onDark`): Find your night, Check in, Choose your matches |
| **Violet** (`helper`) | Sign Up in the header (its own classes), Apply filters, Reset filters, Generate report, Send test email, Send test SMS, Open, Use for this event, Bookings on the dashboard, Make an ad, Check in on the bookings list, and the play button on a video (its own classes, in `Video.tsx`) |
| **Outlined** (`secondary`, `ghost`, `light` on plum) | As before |
| **Rust outline** (`danger`) | Cancel event, Finish cancelling, Delete event, Delete selected, Delete member, Delete promotion, Delete franchisee, Cancel (a blast that's sending), Remove link, and the answers to questions that open in the page itself: "Yes, cancel and refund", "Yes, delete it", "Yes, delete" and "Yes" (a series) |
| **Solid rust** (`dangerSolid`) | Only the last button of a pop-up: "Yes, delete", "Yes, delete permanently", "Yes, cancel the send", Stop re-using |
| **Rust words** (`wordButtonClass(true)`) | Delete in tables and on ads, Remove photo, logo or image, Remove (a saved filter on a blast's Send tab) |

Decisions:

- A page or an empty list with one single button gets a red one, also when it only opens another page (Go to My Match History, View bookings). With no blasts or no events yet, the page and the empty box both have it.
- The design has two red buttons near each other in two places: the homepage's top (Find your night, and Book a seat on the next event) and Members (Add member, Blast these filtered members).
- My Account and Finish setting up show up to three things to do. Each has its own box, so each keeps its own main button.
- A small question inside a form (Replace the venue's details, Add or Save link) works like a pop-up: a red answer and an outlined Cancel.
- "Cancelled" labels, a bounced email address and a loss in Reports are rust, like the errors.
- In the Ad Maker's pictures red is only for "Book now" and the light template's second headline line. The small line above the offer on the light post stays violet.

## Hearts that mean a match

| Where | New look |
|---|---|
| Homepage "Get your matches" and "Mutual matches only", event page, How speed dating works, Log In, Members "Total matches", Reports "Match rate" | White on a red circle: `circleClass` |
| Homepage quotes, My Match History, "Date" when choosing at an event, one member's "Date match", Manage Event, Matches and choices | Red on blush: `paleCircleClass`, or `bg-blush text-match` |

Friend matches stay lime, "No" stays grey.

## What colours alone can't do

- The rating pop-up has a round dot beside Date, Friend and No, and no icons. Only its colours changed, so there's no heart in it. The list behind it does have the icons.
- Not on the site, though the kit's list has them: Schedule blast, a Search button, a Refund button, Cancel booking (members email Gil; staff choose "Cancelled" in a list), Reply in Member Feedback.
- "Pay" is on Stripe's own page. Its colour is set in Stripe.
- Pop-ups say "Yes, delete", where the kit prefers "Delete ad". That's text, so it stays.
- No page has the look from before the redesign.

## Pages that weren't on the user's list

They follow the same rules, and look right in every state.

| Who | Pages |
|---|---|
| Visitors | The last step of signing up (`/complete-signup`), Unsubscribe from a text message (`/optout`), the error page, "This event isn't available" |
| Members | My Account, Finish setting up, Event news and offers, Verify your mobile, "You're booked in!", "Your session has expired" |
| Gil and franchisees | Manage Event, the check-in QR sheet, a series of events. Franchisees use the same pages as Gil, with their own locations only |
| Gil | Matches and choices, one member, add a member, Blast filtered members |
| Logged in, but not allowed | "This area is for FastMatch staff", "This page is for FastMatch head office" |

Affiliates have no login and no pages of their own.

## After going live (the user)

- Stripe, Settings, Branding: the button colour, #D6293F.
- Emails already in people's inboxes get the new logo by themselves, within about 4 hours. Their button stays violet: a sent email can't be changed.
- Social Ads: open each saved ad and press Save, or its small picture keeps the old colours and logo. Pictures already posted don't change.
- The logo on Stripe, Google, Facebook and the rest: the files in `fastmatch-redesign/logo-final/for-other-sites` have the new one since 31 December, and the README there says which goes where.

## Shared pieces, new in this update

| Piece | Where |
|---|---|
| `cta`, `match`, `blush`, and rust in `error` | `SITE_PALETTE` in `src/lib/brand.ts` |
| The emails' own colours, with their red button (`cta`) | `EMAIL_PALETTE`, same file. The button is `emailButton` in `src/lib/emails/layout.ts` |
| Shadows `ticket` (plum tickets), `step` (the homepage's three steps) and `bar` (the bar at the bottom of the screen) | `tailwind.config.ts` |
| The circle behind an icon: lime, or lilac for a pale one; red or blush for the heart | `circleClass(icon)` and `paleCircleClass(icon)` in `src/components/Icon.tsx` |
| A date match's label in the admin | `tone="blush"` on `Badge` in `src/components/ui.tsx` |
| Did only colours change? | `same-place.cjs` in the test tools: every element's place, words, letters and colours, against the version before |
| Does every button have the right colour, in every state? | `button-looks.cjs` and `button-states.cjs` in the test tools |
| Is anything red that shouldn't be? | `red-rules.cjs` in the test tools |
| The Ad Maker's colours for both templates | `THEMES` in `src/app/admin/ad-maker/ad-maker.html` |
| Did only colours change in the Ad Maker's pictures? | `ad-draw.cjs` in the test tools, with `old-ad-maker.cjs` for the version before |

## Seen on the way

- The year in the footer is written by the server, on Sydney's clock, and again in the browser. For a few hours at New Year a visitor in Perth gets another year there, and React draws the page once more (error 418). Harmless, and not a colour: left as it is.

## Log

**Batch 7, 31 December 2026.** The emails. `emailButton` is red (#D6293F, white words), from a colour of the emails' own. `public/brand/fastmatch-logo-email.png` has the new logo, drawn from the site's own file at the same size, with the same 16 px of white around it and the same file name.

All 34 emails the site can send, blasts and the alerts to Gil included, were made with made-up people from the live code and the new code. The button's colour is the only difference in them, letter for letter; 15 have no button, so only their logo changed. The same links, pictures, unsubscribe links and subjects. Nothing moved, at computer and phone width, and they look right in Safari's engine (Apple Mail) and in a mail app that darkens everything. The blast previews in the admin show the new look. None of the 25 saved blasts has HTML or a banner of its own, so all of them follow. Nothing was sent. All 910 unit tests, types, lint and the build pass. Pictures: `fastmatch-redesign/screenshots/batch-red-7/index.html`.

**Batch 6, 31 December 2026.** The clean-up. Two colours that nothing used any more are out of the list: the old lime button's, under the mouse and pressed. All else the searches find is meant to stay: violet where violet stays, and plum at half strength only in the Ad Maker's pictures, as in the design. No old error red, pink, glow or purple shadow is left on the site, and every picture and logo file is in use.

Every page once more, compared with the live version by script: 291 pages and 44,565 elements at 390, 768 and 1440 px, for visitors, members, Gil and a franchisee. Nothing moved and no word changed. The homepage has one empty element less, the glow in the plum band. What the admin's forms send is the same as on the live version, and all 95 emails are the same, letter for letter. Every form, filter, menu, pop-up and button was used in every state, in Chrome and in Safari's engine, at 32 widths, and for real in the private database. The user's own list of pages was checked line by line. There are never two red buttons in one form, card or pop-up, except the ones under "Decisions", and nothing else is red but the hearts and "face to face.". Hover, pressed, focus, waiting, busy and error were tried on forms of a visitor, a member, Gil and a franchisee. The accessibility checker finds nothing on any page. All 910 unit tests, types, lint and the build pass. Only the checks for readers in Perth and London fail tonight, because of the year in the footer (see "Seen on the way"): with the server's clock in 2026 they pass. Pictures, with the iPhone's own: `fastmatch-redesign/screenshots/batch-red-6/index.html`.

**Batch 5, 31 December 2026.** The Ad Maker's pictures, all in `ad-maker.html`. One line isn't a colour: words in a colour picked by hand get a box behind them when they can't be read there, and that limit went from 2.2 to 2.33. The dark template's offer strip is darker now, and violet words on it would have lost their white box. With the new limit all 78 pairs of a colour and a background are as before.

Compared with the live version by script: 24 ads in four sizes, with Gil's six ads as they are now and his own photo, ads with colours picked by hand, and nearly empty ones. Every word, box, line and photo is in the same place at the same size, 12,888 in all, and every colour picked by hand is the same. The downloaded pictures match the ones in the kit's `ads/`, in both templates and all four sizes. On the page itself nothing moved. Every tool, box, photo, size and button was used, and what's saved is the same as with the live version. All 910 unit tests, types, lint and the build pass. Pictures: `fastmatch-redesign/screenshots/batch-red-5/index.html`.

**Batch 4, 31 December 2026.** The admin's hearts. Compared with batch 3 by script at 390, 768 and 1440 px, for Gil and for a franchisee: 129 pages, 24,305 elements. Nothing moved and no word changed. Every list, form, filter, tab, pop-up and button of the admin was used in every state, at 32 widths, and for real in the private database: all 34 checks and 8 real runs pass, the dashboard's too, which had failed just after midnight in batch 1. All 910 unit tests, types, lint and the build pass. Pictures: `fastmatch-redesign/screenshots/batch-red-4/index.html`.

**Batch 3, 31 December 2026.** The member pages. Compared with batch 2 by script at 390, 768 and 1440 px, for a member, a new member and one with everything still to do, and with the answers chosen and the pop-up open: 94 pages, 12,515 elements. Nothing moved and no word changed. Checking in, choosing, sending, booking, the history, profile, password, feedback and invitations were used in every state, with made-up answers and for real in the private database. All 910 unit tests, types, lint and the build pass. One check, for a reader in Perth, fails tonight because of the year in the footer (see "Seen on the way"). Pictures: `fastmatch-redesign/screenshots/batch-red-3/index.html`.

**Batch 2, 31 December 2026.** The visitor pages. Compared with batch 1 by script at 390, 768 and 1440 px, also as a member, a new member and Gil see them: 88 pages. Nothing moved and no word changed. The homepage has one element less, the light in the plum band. "✓ Code applied" lost its typed tick for the site's own (an icon in a lime circle), and its words are in ink: the one change that isn't only a colour. Every form, filter, menu, link and question was used, with every state of the pages, at 32 to 36 widths. How speed dating works says Gil's own words, compared with his PDF letter by letter. All 910 unit tests, types, lint and the build pass. Three checks, for readers in Perth and London, fail tonight only because it's 2027 in Sydney and still 2026 there (see "Seen on the way"): with the test server's clock in 2026 they pass. Pictures: `fastmatch-redesign/screenshots/batch-red-2/index.html`.

**Batch 1, 31 December 2026.** Every main button is red, with one change in `button.tsx`. The violet ones, the rust ones in pop-ups and "Remove" on a blast's Send tab got their own `variant`. The Ad Maker's page has the same in its own styles; its pictures wait for batch 5. Errors are rust everywhere, shadows are grey, and the light behind page titles, form pages, plum tickets and "no photo" boxes is gone.

Compared with the live version by script, at 390, 768 and 1440 px, for visitors, members, Gil and a franchisee: 279 pages and 43,446 elements. Nothing moved and no word changed (only a test member's visit counter went up); every change of colour is one from the plan. 95 emails made with the old and the new code are the same, letter for letter. Every form, filter, menu and pop-up was used, with made-up answers and for real in the private database, and the look of every button the admin's checks saw, 270 by name, was read in every state. All 910 unit tests, types, lint and the build pass. Not one check failed because of this change. Two only failed because Sydney had just gone into 2027 (dates "today" on the dashboard, and the year above): run `dash-use.cjs S` again in batch 4. Pictures: `fastmatch-redesign/screenshots/batch-red-1/index.html`.
