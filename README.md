# fastmatch.com.au — codebase (in progress)

Started directly in this chat (no network access here, so nothing has been
installed or run/tested yet — that's the first thing your developer needs to
do). Built to match `fastmatch-com-au-spec.md` and follow the same stack/
patterns as the FastmatchLive codebase.

## What's actually written so far

- **`prisma/schema.prisma`** — the full database schema: Member (with
  isAdmin), City, EventTheme, EventSeries, Event, Booking, Rating, Match,
  DiscountCode. Ratings are stored as proper rows (not the old
  comma-separated text), and there is nowhere in this schema that a raw card
  number/CVV can be stored — payments go through Stripe only.
- **`src/lib/auth.ts`** — session handling (JWT in an httpOnly cookie) and
  admin check. Admins are just Members with `isAdmin: true` — no separate
  admin table, since this is a single-operator business.
- **`src/lib/calculateMatches.ts`** — the actual Date/Friend/No matching
  algorithm (mutual Date → date match, Date+Friend or mutual Friend → friend
  match, otherwise no match).
- **`src/scripts/calculateMatches.ts`** — the results job, run every hour: it
  calculates each event's matches once midnight has passed in its own city.
- **`src/lib/sendMatchEmails.ts`** — groups matches by attendee, ready to
  send, but the actual send call is a stub until an email provider is wired in.
- **Auth routes**: register (enforces 18+ and T&Cs acceptance), login,
  forgot-password, reset-password.
- **Event routes**: admin create (single or repeat series), admin list, admin
  edit/delete (delete-if-no-bookings, else cancel — matches the old system's
  real behaviour), bulk series actions (delete/publish/unpublish the whole
  series at once, same pattern as FastmatchLive).
- **Booking + Stripe**: create a booking (capacity check, badge assignment,
  discount code validation), Stripe Checkout session, and the webhook that
  only confirms the booking once Stripe actually confirms payment (per the
  T&Cs: "your card will not be debited until your place is confirmed").
- **Check-in**: the shared-QR check-in endpoint and the live roster endpoint
  (only checked-in attendees appear, matching the event-night design).
- **Match submission**: "Submit Matches" endpoint, and the admin's manual
  "close event now & calculate early" override.
- **Discount codes**: list/create/edit/delete — editing an existing (including
  expired) code works instead of only being able to create new ones.
- **Members**: search/filter with summary totals (count, gender split, total
  matches) alongside the results. "Joined from / to" (Dec 2026) filters by
  the day a member joined (`Member.createdAt`, whole Sydney days, either end
  optional): on the list, in its "Joined" column and CSV, and as two boxes on
  a blast's Send tab (`joinedFrom`/`joinedTo`, kept by `blastFilterSchema`).
  Imported members kept their old site's join date (none: 10 Nov 2026, the
  import day). The list is **paginated** (50 per page), with totals
  computed via database-level aggregates rather than loading rows, since
  the real member count is 64,286 and only going to grow. Page numbers with
  First/Last and "Go to page" (`src/components/Pagination.tsx`,
  `src/lib/pageItems.ts`). The page, filter and sort are kept in the address
  (a reload or the browser's Back returns to them) and remembered for the
  browser tab, so "Back to members" on a member's page, Add member and the
  blast page returns to the list as it was left
  (`src/lib/membersListReturn.ts`). The CSV export streams in batches of
  5,000 (`src/app/api/admin/members/export/route.ts`) instead of loading every
  member at once. Tested Dec 2026 with about 200,000 members: any page in
  under half a second, the export in about 16 s using ~440 MB (it used 1.9 GB
  before). Individual member
  detail view (`GET /api/admin/members/:id`, includes booking and match
  history — "click a member to view their details" on the real screen).
  **Filter and Blast** (`POST /api/admin/members/filter-and-blast`) — takes
  the current Members filter and creates a new draft blast pre-filled with
  it, matching the real shortcut button exactly.
- **Email/SMS marketing (matches the real old Blast system, including its
  reusable-template behaviour)**: `src/lib/memberFilter.ts` is the one
  shared filtering implementation used by both Members and Campaigns. A
  **Campaign is reusable** — it can be sent multiple times, each an
  independent `CampaignSend` row (its own status/progress/recipient list),
  exactly like the real system's Details/Send/History tabs. "Unused" means
  zero sends yet; once sent at least once, direct Edit/Delete are replaced
  by **Duplicate** (`/duplicate`, fresh editable copy) and **Stop re-using
  blast** (`/stop-reusing`, sets `reusable: false`) — matching the real
  action bar exactly. `sendEmail`/`sendSms` are independent toggles (can
  both be on). Flow: create → **preview** (`/preview`, accepts an
  in-progress filter before it's saved) → **test send** (`/test-send`, to
  any freely-typed address/number, not a fixed one) → edit if still Unused →
  **Send Blast Now** (`/send`, starts a new `CampaignSend`) → **pause/
  resume/cancel** per-send (`/sends/:sendId/pause` etc.) → **History**
  (`GET /sends`, every past send of this blast). A send still going shows its
  progress on the Send tab and a progress bar in History, updated every 2
  seconds, including after the admin leaves the blast and comes back.
  Who each blast reached is recorded as each email or text goes out
  (`BlastRecipient`, `src/lib/campaigns/blastRecipients.ts`; sends before Dec
  2026 filled in from their lists by the migration), so the Send tab's
  "Leave out members this blast has already been sent to" (`leaveOutSent` in
  the saved filter, applied by `recipientFilter` with the blast's id) sends a
  re-used blast only to members it hasn't reached yet.

  **Batched, not one long loop**: real list sizes run 100-5,000, which risks
  a serverless timeout if sent in one request. `processCampaignSendBatch()`
  handles 100 recipients per call and returns; `src/scripts/
  processCampaignSends.ts` is a scheduled job (run it every 1-2 minutes,
  same mechanism as the hourly match-calculation job) that drives every
  in-progress send forward until complete. `/send` and `/resume` process one
  batch immediately for responsiveness, then the scheduled job takes over.
  Pause/cancel take effect at the next batch boundary, not instantly
  mid-batch.

  **Paced under Mailgun's limit** (28 Nov 2026): Mailgun refuses more than 26
  recipients in 30 seconds from our domain, so each blast email waits for its
  turn (`src/lib/campaigns/pacing.ts`, one every 1.5 s across the site,
  `BLAST_EMAILS_PER_30S`), and a "try again later" (4xx) answer is tried again
  at the time Mailgun gives (`src/lib/emails/retry.ts`; every email gets one
  retry, blasts several). Members still refused are kept on the send
  (`emailFailedIds`), and History offers "Send to the N who missed out" (an
  email-only resend, `/sends/:sendId/missed`).

  **Email check** (29 Nov 2026): every address was checked with DeBounce and
  imported with `npm run import-email-check` (`src/scripts/importEmailCheck.ts`,
  `src/lib/emailCheck.ts`): Invalid → marked bounced; Unknown/Risky → held back
  from email blasts (`Member.emailHeldBack`, shown on the admin member page)
  until they're un-held on their member page, the member uses a link we emailed
  them, or a blast email is delivered (`npm run clear-held-back-delivered`).
  The Send tab's tick box to include them was removed on 13 Dec 2026, as
  two-thirds of those tried bounced.

  **Link tracking** (Dec 2026, `src/lib/blastLinks.ts`): as each blast email
  goes out, its links to pages on this site become
  `/r/<link>.<member>.<HMAC signature>` (key from `JWT_SECRET`, no expiry).
  `src/app/r/[token]/route.ts` records the click (`BlastClick`, one row per
  member and link) and 302s to the address stored in `BlastLink` — never one
  from the request, and only on this site. A bad token goes to the homepage.
  Not tracked: Unsubscribe, Update your details, other sites, tel:/mailto:,
  test sends and every transactional email. Mailgun's own click tracking stays off.
  Gil sees them on a blast's Clicks tab (`/api/admin/campaigns/:id/clicks`),
  on each member's page, and with the Members list's "Clicked a link in"
  filter: one blast (`clickedBlast=<blast id>`, choices from
  `/api/admin/members/clicked-blasts`, newest first) or any blast
  (`clickedBlast=any`; an older `1` means the same). A blast made from that
  list keeps it. `GET /api/admin/sms-credits` is a placeholder for the provider
  balance banner ("194.250 credits remaining"). Email sending is real
  (Mailgun over SMTP); SMS is a real Cellcast implementation. Both fall back
  to `console.log` when credentials are absent.
- **SEO** (13 Dec 2026, `src/lib/seo.ts`, `src/lib/seoMetadata.ts`): titles,
  descriptions and keywords for the five public pages are edited at `/admin/seo`
  (`PageSeo`), an event's own on its form (`Event.metaTitle` etc.); a blank uses
  the built-in wording. `npm run seed-seo` (preview; `-- --confirm`) fills only
  blanks. Wording still the same as the event's automatic text is remade when
  its details are edited. `/events` and event pages render their details on the
  server for logged-out visitors, so search engines don't see "Loading events".
  `htmlLimitedBots` in `next.config.mjs` keeps the tags in `<head>`.
- **Event addresses** (Dec 2026, `src/lib/eventUrl.ts`): a public event is at
  `/events/speed-dating-35-to-50-sydney-34` (type, ages, city, `Event.number`),
  made by `eventPath`. Only the number finds it; old ids and old words get a
  308 to the current address (`src/lib/eventAddress.ts`, asked by the root
  layout). Draft and hidden events stay on their id, as numbers can be guessed.
  Admin, the API, check-in and booked pages use the id.
- **Meta Pixel** (Dec 2026, `src/lib/metaPixel.ts`, `src/components/MetaPixel.tsx`):
  id from `NEXT_PUBLIC_META_PIXEL_ID`, read by the root layout per request (a
  restart, not a rebuild; empty = no pixel). PageView on public pages, event
  pages and the booked page only (`pixelAllowedOn`): never admin, members' own
  pages or emailed-link pages. `autoConfig` off; Meta's own SPA PageViews off
  (`disablePushState`). From the booked page, once per booking
  (`src/lib/pixelPurchase.ts`, `Booking.pixelPurchaseAt`), online bookings in
  their first day: Purchase, value = member + friends booked in; a free one
  (100% code) CompleteRegistration with no value (`bookingPixelEvent`). Both
  use `eventID` = booking id (for Conversions API dedup later). Bookings Gil
  records (pay at door, cash, desk card) send nothing. No names, emails or phones.
- **Social Ads** (20 Dec 2026, `/admin/social-ads`, `src/lib/socialAd.ts`):
  ads from Gil's Ad Maker (`/admin/ad-maker`, `?event=` new, `?ad=` saved) are
  kept in `SocialAd` (a JSON design, plus a small picture for the list). Using
  one for another event always makes a copy: ages, venue and date change, the
  headline and "Meet up to…" only while they're still the event's own words
  (`designForEvent`). Unsaved changes are also kept in the browser until Save.
  A franchisee sees only their own ads. The Ad Maker is one HTML page that
  draws on a canvas, with the fonts in `public/fonts`; its route puts in the
  admin's header and footer.
- **Bounce handling**: `src/app/api/webhooks/email-bounce/route.ts` — instead
  of routing bounces to a separate inbox for a human to read (the old
  system's approach), the email provider posts bounce events here
  automatically. The member's `emailBounced` flag gets set immediately and
  they're excluded from all future campaign sends — no inbox involved at all.
  Immediate send-time failures are also caught and flagged the same way.

- **Standard admin/compliance routes**: forgot-password + reset-password
  (token-based, for a forgotten password), change-password (for a logged-in
  member from Account), unsubscribe — both the emailed token-link version
  (`/api/unsubscribe`) and the in-app version from Account
  (`/api/account/unsubscribe`), and Contact Us (`/api/contact-us`, sends to
  gil@fastmatch.com.au). T&Cs acceptance is already enforced at registration
  (see auth routes above). Privacy Policy and Terms & Conditions are
  **content-only** — the text is drafted in the spec doc but there's no page
  to display it yet (falls under the UI pages gap below).
- **Email templates**: `src/lib/emails/` — booking confirmation, pre-event
  reminder, event change notification, match results, and campaign/marketing
  templates, all in a shared layout matching the real old-system emails'
  structure and tone (booking confirmation and match results are wired into
  the actual booking/matching flow; the reminder and change-notification
  templates exist but aren't triggered by anything yet — no reminder
  scheduler or event-edit-triggers-notification logic written). The
  provider call itself (`src/lib/emails/send.ts`) is still a stub.

## Avoiding spam flags

Real answer to "how do we avoid being labeled as spam" — mostly DNS/provider
setup, not app code, but worth having written down:

- **Authenticate the sending domain**: SPF, DKIM, and DMARC DNS records for the
  Mailgun sending domain, `mg.fastmatch.com.au` (its records live in the
  fastmatch.com.au DNS zone). Mailgun provides the exact records.
  Without these, mail providers distrust the sender by default. The sender
  address must always match a Mailgun-verified domain — it is read from
  `EMAIL_FROM_ADDRESS`, never hard-coded.
- **Send from a real, monitored address** (e.g. `no-reply@fastmatch.com.au`
  for transactional, maybe `news@fastmatch.com.au` for campaigns) — not a
  freemail address.
- **Every marketing email needs a working unsubscribe link** (already built)
  — providers and spam filters both check for this.
- **List hygiene matters most**: sending to bounced/invalid addresses
  repeatedly is one of the biggest drivers of being flagged. The bounce
  webhook above handles this automatically going forward.
- **Warm up sending volume** on a new domain/provider — don't blast 3,000
  emails on day one; ramp up over the first couple of weeks.
- **Avoid spam-trigger patterns** in subject lines/content (ALL CAPS,
  excessive exclamation marks, "FREE" in the subject line) — the old
  "HALF PRICE LAUNCH OFFER!" style subject lines are worth toning down
  slightly for deliverability, even if the offer itself stays the same.

## Communication flow (confirmed)

1. **Register** → welcome email with verification link AND an SMS with a
   6-digit code — **both** must be completed (`emailVerified` +
   `mobileVerified`) before the member can book an event (enforced in the
   booking route). `verify-mobile` and `resend-mobile-code` routes handle the
   SMS side. ✅ wired
2. **Book** → booking confirmation email with check-in link (`eventEmails.ts`
   `bookingConfirmationEmail` via `sendBookingConfirmation.ts`) ✅ wired
3. **Event date/time changed** → email + SMS to every confirmed booking
   (`eventChangeEmail` + `eventChangeSms`, triggered from the admin event
   PATCH route) ✅ wired
4. **Event invitations** (marketing, to entice bookings) → Campaign system
   (`campaignEmail.ts`, admin creates + sends against a filtered member list)
   ✅ wired
5. **Matches after the event** → match results email (`matchResultsEmail.ts`
   via `sendMatchEmails.ts`) ✅ wired

All five are wired end-to-end in terms of logic/templates, and the provider
connections are now real: `src/lib/emails/send.ts` sends via Mailgun SMTP
(nodemailer), and `src/lib/sms/send.ts` sends via Cellcast. Each falls back to
`console.log` when its credentials are unset, so local dev and CI never send
anything. Campaign blasts use `sendSmsBulk`, which sends a whole 100-recipient
batch in one Cellcast request. See `cellcast-implementation-notes.md` in the
repo root for the Cellcast contract and its open questions.

- **Member import**: `members-import/` (see its README.md). The old site's
  database dump is turned into a CSV on your own computer
  (`convert-old-members.ts`), then imported on the server with
  `npm run import-members -- path/to/members.csv [--dry-run]`, 500 at a time,
  skipping anyone already on the site, so it can be re-run safely. Never
  imports card data or old passwords (imported members use "Forgot password"
  to set one; the login page says so), and doesn't email or text anyone.
  Members come across with what they have: no mobile or no city of the
  site's is fine (they add them in Edit profile), and they accept this
  site's T&Cs before their first booking.

## What's not written yet

Registration/login/booking/admin **UI pages** (everything above is API routes
only, no actual screens yet), the event-night check-in page UI, admin
Reports (summary + per-event), the actual email/SMS provider connections, a
reminder-email scheduler (template exists, nothing triggers it), CSV export
for filtered members, and the legal pages (T&Cs/Privacy text is already
drafted in the spec doc, just needs wiring into actual pages).

## Known issue to fix before running — Next.js 15 params signature

`package.json` specifies Next.js 15, but **all 20 dynamic routes in this
codebase** (anything with `[id]`, `[eventId]`, etc.) use the pre-15 params
signature: `{ params }: { params: { id: string } }`. Next.js 15 made
`params` a Promise — the correct signature is
`{ params }: { params: Promise<{ id: string }> }` with `const { id } =
await params;` inside the handler. This will fail to build as-is. Either
fix all 20 route files to the Next 15 signature, or pin `next` to `^14.0.0`
in package.json instead (simpler if there's no reason to be on 15
specifically) — your developer's call, but this needs a decision before
the first `npm run build`.

## First steps for your developer

1. `npm install`
2. Set up a MySQL database, put its connection string in `.env` as `DATABASE_URL`
3. Also set in `.env`: `JWT_SECRET`, `APP_URL`, `STRIPE_SECRET_KEY`,
   `STRIPE_WEBHOOK_SECRET`, and for the providers: `MAILGUN_SMTP_USER` /
   `MAILGUN_SMTP_PASS` / `EMAIL_FROM_ADDRESS` (email) and
   `SMS_PROVIDER_API_KEY` / `SMS_PROVIDER` (SMS) — both features work without
   these set (fall back to console.log stubs), so they're not required to
   get the app running, only to actually send anything
4. `npm run prisma:migrate` to create the tables from the schema
5. Continue building out the UI pages listed above — the API routes already
   written show the intended pattern/conventions to follow
6. See `fastmatch-com-au-deployment-guide.md` for hosting/launch steps once
   the app is further along
