# Redesign progress

The rules are in `CLAUDE.md`, under "Redesign". Work on the branch `redesign`, one commit per batch, never pushed. The last section says how to run the tests.

**Now:** batches 1 and 2 are done. Next is batch 3.

## Batches

"PDF" means the numbered items in `content-audit/fastmatch-updated-content.pdf`.

- [x] **0. Plan.** Approved 28 December 2026.
- [x] **1. Design system:** colours, fonts, logo, favicon, buttons, fields, cards, chips, notices, tables, pop-ups, page numbers, loading screens, header, phone menu, footer. PDF 213 to 217, 219.

Visitors
- [x] **2. Homepage** `/`. PDF 1 to 56, except those listed under "Left out".
- [ ] **3. Upcoming Events** `/events` for visitors. PDF 57 to 75. The cards are done (batch 2).
- [ ] **4. Event Details** `/events/[event]`. PDF 76 to 104.
- [ ] **5. Contact, Log In, Sign Up** `/contact`, `/login`, `/register`. PDF 191 to 212.
- [ ] **6. Password, email and unsubscribe pages** `/forgot-password`, `/reset-password`, `/set-password`, `/verify-email`, `/complete-signup`, `/unsubscribe`, `/optout`, and `/verify-mobile` (members).
- [ ] **7. Terms, Privacy, page not found, error page.** `/terms`, `/privacy`, `not-found.tsx`, and a new `error.tsx`.
- [ ] **7b. New pages** (allowed by the user on 28 December). `/how-speed-dating-works` (PDF 123 to 156), `/valentines-day-speed-dating-sydney` (157 to 166), `/speed-dating-over-40s-sydney` (167 to 183). Then the links to them (26, 34, 35, 53, 62, 89, 214, 218) and `src/app/sitemap.ts`. The PDF wants the Valentine's page live by mid-January.

Members
- [ ] **8. Upcoming Events, My Match History** `/events` for members, `/matches`. PDF 57 to 75, 231.
- [ ] **9. Feedback, Tell A Friend** `/feedback`, `/tell-a-friend`. PDF 231.
- [ ] **10. My Account** `/account`, `/account/edit-profile`, `/account/change-password`, `/account/finish`, `/account/unsubscribe`.
- [ ] **11. Booking and the night** the booking part of the event page, `/events/[event]/booked`, `/events/[event]/checkin` (check-in, rating, results). Needs a Stripe test key (answer 8).

Admin (Gil, and franchisees where marked F)
- [ ] **12. Dashboard** `/admin` F, and the message for people who aren't staff. The header and menu were done in batch 1.
- [ ] **13. Events** `/admin/events` F, `/new` F, `/[event]` F, `/[event]/edit` F, `/admin/events/series/[series]` F.
- [ ] **14. Bookings** `/admin/events/[event]/bookings` F, `/bookings/new` F, `/members/new` F, `/checkin-qr` F, `/matches`.
- [ ] **15. Blasts** `/admin/blasts`, `/new`, `/[blast]` (Preview, Send, History, Clicks), `/[blast]/edit`, `/admin/members/blast`.
- [ ] **16. Members, Venues** `/admin/members` F, `/admin/members/new`, `/admin/members/[member]`, `/admin/venues` F.
- [ ] **17. Social Ads, Ad Maker** `/admin/social-ads` F, `/admin/ad-maker` F. PDF 226 to 229.
- [ ] **18. The rest** `/admin/discounts` F, `/admin/reports` F, `/account` for staff F, `/admin/affiliates`, `/admin/franchises`, `/admin/event-types`, `/admin/seo`, `/admin/feedback`.
- [ ] **19. Clean-up** old colours, fonts and unused styles, every page once more, the final lists.

## The user's answers (28 December 2026)

1. Where the two PDFs differ, the content PDF wins. The homepage heading is "Speed dating in Sydney, face to face".
2. Remove the explainer video from the homepage.
3. Homepage: add "Where we meet in Sydney" and "Common questions". Leave out "Why speed dating instead of another app?" and "More than a match".
4. Keep today's four real photos under "What a night actually looks like", in the design's frames. The other photos are the kit's.
5. New pages are fine. Never create an event.
6. Leave out anything that waits for Gil, and list it after the batch.
7. New pages such as "How speed dating works" are fine, new events never. Whether they go on the Meta Pixel's list (`PIXEL_PAGES` in `src/lib/metaPixel.ts`) is ours to decide in batch 7b: read that file first.
8. For batch 11 a Stripe test key: tell the user when the batch starts, or look in the local `.env` (they think it's there). On 28 December `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in it were empty, so they need to be asked. Never print a key, and use it only in the scratch copy.

## Decisions

- Say "events", not "nights". Only the button "Find your night" keeps it.
- "Australia's original", "pioneered" and "since 1999" become "Established 1999". The name in text is "FastMatch".
- "Verified members" becomes "Confirmed members". "Match by midnight" becomes "after midnight".
- An event's heading is built from its type, city and ages. The name typed in admin shows too when it says more than the ages.
- "inc one drink" shows only where the event has it.
- The homepage has the kit's three steps, worded from the PDF's six. Its age buttons show an event when at least half of its ages are in the group, or when it takes everyone in the group. A button with no events doesn't show.
- The homepage's "next event" is the first that isn't sold out, and that the member hasn't booked and could book.
- Lists of events show "Booked in" or "Sold out" in place of the price, with "View event" as the button.
- The heading over the homepage's events names Sydney only while every listed event is there.
- Where a list is empty, use `NothingHere` in `layout.tsx`.
- Contact has the kit's four questions, with the PDF's answers 147, 151, 140 and 138.
- The Ad Maker's "Start from" texts use PDF 226 to 229.
- Admin lists stay as cards on phones.
- My Match History loses "Other events": the kit leaves it out, and PDF 231 does too. (On 6 October the user had chosen to keep it. They were asked again on 28 December and didn't object.)
- The menu says "How it works", as the kit writes it. It goes to the homepage section until batch 7b makes the page.

Wording for events (PDF 66, 76, 77, 80, 81):

- Title: `[Type] [city], Ages [45–60], [Tue 23 Feb] | FastMatch`. Drop "| FastMatch" when it passes 60 characters.
- Description: `[Type] in [city] for singles aged [45] to [60]. [Tuesday 23 February 2027], [7pm], [venue], [suburb]. [$49 inc one drink]. Book online.`
- Heading: `[Type] in [city], Ages [29] to [45]`, and under it `[Wednesday 3 March, 7:00 pm] · [venue, address, city]`.
- Cards: `Ages [45] to [60]`.
- The suburb is what follows the last comma of the venue's address, or the city when there's no comma.
- `autoEventSeo` in `src/lib/seo.ts` is also used by `EventSeoFields.tsx` and `src/scripts/seedSeo.ts` (locked: check it still compiles and behaves). Its tests are in `src/lib/seo.test.ts`.

## More than looks

Small code changes the design needs. Each is reported in its batch.

- 1: the header shows the member's initials (done). `/#how-it-works` scrolls to its section (done).
- 2: the homepage loads upcoming events, and `/events` reads its first view with the same function, `src/lib/upcomingEvents.ts`: the rules of `GET /api/events`, read only (done).
- 3: the filters work in the browser. The list has price and offering already.
- 4: "More events near your age", the new Google wording and its tests.
- 5: Show and Hide on password boxes. `PasswordInput` is already in `complete-signup/page.tsx`.
- 7: an error page.
- 10: the next booking on My Account, from the existing `/api/account/bookings`.
- 17: the Ad Maker's drawing code, and one small change in `ad-maker/route.ts`.

## Left out, waiting for Gil

The questions are on the last page of the content PDF.

- PDF 42 (caption under the event photos), 46 to 50 (couples' stories), 184, 185, 187 and 189 (so the whole About page), 200 and 201 (venues and franchises on Contact), 232 (Terms and Privacy wording).
- PDF 88 and 147 (the short refund rules) can go in, but Gil should read them once.

Also left out:

- PDF 223 to 225: emails and SMS, which this job doesn't touch. 219's idea of changing `src/lib/brand.ts` for the emails too.
- PDF 100 and 101: these messages are inside the booking logic.
- Group sizes such as "up to 12 people" (6, 84, 126, 141, 164). The site keeps maximums private, and one event has 15 places. The homepage leaves the number out. Do the same in batches 4 and 7b.
- PDF 27 to 31 and 43 to 45, two homepage sections (answer 3). 19, the video (answer 2). 32, 33 and 36: the age buttons do that job.
- Links from the homepage to the new pages (26, 34, 35, 53): batch 7b adds them.
- The guest quotes in the design.
- PDF 220, the Valentine's bar: only with the page in batch 7b, and to come down after 17 February.
- SEO jobs that aren't wording: a "Free" label, a sharing photo, the old site's links, a review link, hiding Forgot password from Google.

## Questions

For the user
- 11: a Stripe test key (see answer 8).

For Gil: none new. The 13 in the content PDF are still open.

## To do in admin before going live

The full list, with the new wording, is `dynamic-content.md`. The ones that show most:

- Wide photos without words for the events. The Valentine's card is square, and its words sit under the date.
- Addresses with a comma before the suburb (PDF 115, 118). Until then every card says "Sydney".
- The homepage's three SEO boxes: empty them, and the new wording shows.
- Empty SEO boxes on events 37, 40, 41, 42, 46 and 47, for the same reason (batch 4).
- Offerings on six events, if they include a drink. Only 40 and 52 have it.

## Shared pieces, from batch 1

| Piece | Where |
|---|---|
| Colours | `SITE_PALETTE` in `src/lib/brand.ts`. `BRAND_*` in the same file belong to the emails: never change them. |
| Sizes, corners, shadows, soft light | `tailwind.config.ts`: `text-h1`, `text-h2-admin`, `rounded-card`, `shadow-card`, `bg-glow` and so on |
| Focus rings, card hover, `.admin-table` | `src/app/globals.css` |
| Icons | `<Icon name size />` in `src/components/Icon.tsx` |
| Logo files | `public/brand/`. Emails, blasts and ads keep `public/logo.png`. |
| Buttons, chips, tabs, links, word buttons in tables | `src/components/site/button.tsx` |
| Fields, tick boxes, radio cards, errors, notices | `src/components/site/form.tsx` |
| Page heading, two columns, form panel, one-message page, eyebrow, loading | `src/components/site/layout.tsx` |
| Admin fields, text areas, buttons, cards, tables, badges | `src/components/ui.tsx` |
| The box round every field | `CONTROL` and `SELECT` in `src/components/controlClass.ts` |
| Header sizes and where the menu folds | `src/components/siteHeaderLayout.ts` |
| Pop-up, spinner, page numbers | `Modal.tsx`, `Spinner.tsx`, `Pagination.tsx` |
| Going to `#section` after following a link | `src/components/site/ScrollToHash.tsx`, in the page itself |

`off:` in a class name means "a button that can't be used now", not one that is busy.

From batch 2:

| Piece | Where |
|---|---|
| Event card, and the grid that makes one from an event | `src/components/site/EventCard.tsx`, `EventGrid.tsx` (`eventCard()`, `EVENT_CARDS`) |
| How an event is written: "Tue 9 Feb", "7 pm", "Ages 45 to 60", its suburb, its own name, the age groups, dates in a line | `src/lib/eventDisplay.ts`, with tests |
| Lime date tile | `src/components/site/DateTile.tsx` |
| "(Sydney time)" for readers on another clock | `src/components/site/ZoneNote.tsx` |
| Questions that open one at a time | `src/components/site/Questions.tsx` |
| Empty list | `NothingHere` in `src/components/site/layout.tsx` |
| A bar at the bottom of the screen | `NextEventBar` in `src/app/page.tsx`. Give it `data-bottom-bar`, so nothing you jump to hides behind it. |
| Space above and below a section | `py-section` |
| The slanted letters (Instrument Serif) | loaded in `src/app/page.tsx` only. The kit has them in two homepage headings and on ads, nowhere else. |

### Old names, to remove by batch 19

- Colours: `plum-50` to `plum-950`, `ink-500`, `ink-600`, `ink-900`, `error-100`, `error-700`, `match-300`, `match-400`, `coral`, `cream`, `green`, `green-dark`.
- `font-display`, `rounded-bubble`, `shadow-photo`, `DecorRing` (batch 11).
- Photos `p2_couple_table.jpg` and `p3_greens_omar.jpg` in `public/photos`: no page uses them now, but look for them in the database (`Event.photoUrl`, blasts, ads) before deleting.

### Colours still typed in the code

`admin/events/page.tsx`, `admin/reports/page.tsx`, `checkin-qr/page.tsx`, `matches/page.tsx`, `EventPage.tsx`, `EventPreview.tsx`, `MemberEventsTable.tsx`. The colours in `RichTextEditor.tsx` belong to the emails: leave them.

### Seen on the way, to fix in their batch

- 8: at 768 px the events table scrolls sideways and hides the Book buttons.
- 12: "Check-in QR" wraps onto two lines on the dashboard cards.
- 13: the events list has its own page numbers. Use `Pagination.tsx`.
- 13 and 16: at 768 px the events, members and venues tables scroll sideways.
- 15 and 18: on the narrowest phones (320 px) the date boxes that sit side by side cut the year off in Chrome, as on the old site. Stack them there.
- Admin pages still have small grey text and capitals in places. The kit's smallest text is 16 px.
- Not ours: going back while the next page is still loading can show that page under the old address, from the homepage at least. It's Next's router, and the live site does it too. A newer Next may fix it.

## Running the tests

The tools and their steps are in `fastmatch-redesign/test-tools`, beside this project: read its `README.md`. They copy the project to a scratch folder and run it there with a private MySQL server that has no real members and no email, SMS or Stripe keys. Never test on `fastmatch_dev`: it holds real members.

Each batch: `npx tsc --noEmit`, `npm test`, the build, `lint.sh`, `a11y.cjs`, then the pictures at 390, 768 and 1440 px, and `iphone.cjs`. `gallery.cjs` saves them in `fastmatch-redesign/screenshots/batch-N` with a page to scroll through.

## Log

**Batch 2, 28 December 2026.** The homepage, with today's four photos, the kit's other photos, and events from the database. `/events` for visitors has the new cards already. The homepage's built-in SEO wording is new, but the saved one in admin still shows. All 860 tests pass (11 new). No change in the locked places.

**Batch 1, 28 December 2026.** Colours, fonts, logo, icons, shared pieces, header, phone menu and footer. Every page now uses them; page layouts and texts are still the old ones. The first pages with the new tables are Venues and Event Types. No change in the locked places. All 849 tests pass.
