# Redesign progress

The rules are in `CLAUDE.md`, under "Redesign". It was made on the branch `redesign`, one commit per batch. The last section says how to run the tests.

**Now:** everything is done and checked (batches 1 to 27), and live since 30 December 2026. The colours changed after that, live since 31 December 2026: see `colour-update-progress.md`. Then How speed dating works got a video: see the log. On hold: the Valentine's page (157 to 166, 220) and its links, until the user decides.

## Batches

"PDF" means the numbered items in `content-audit/fastmatch-updated-content.pdf`.

- [x] **0. Plan.** Approved 28 December 2026.
- [x] **1. Design system:** colours, fonts, logo, favicon, buttons, fields, cards, chips, notices, tables, pop-ups, page numbers, loading screens, header, phone menu, footer. PDF 213 to 217, 219.

Visitors
- [x] **2. Homepage** `/`. PDF 1 to 56, except those listed under "Left out".
- [x] **3. Upcoming Events** `/events` for visitors. PDF 57 to 73, except the Valentine's link of 62 (on hold).
- [x] **4. Event Details** `/events/[event]`. PDF 76 to 104, except 100 and 101.
- [x] **5. Contact, Log In, Sign Up** `/contact`, `/login`, `/register`. PDF 191 to 212, except 200 and 201.
- [x] **6. Password, email and unsubscribe pages** `/forgot-password`, `/reset-password`, `/set-password`, `/verify-email`, `/complete-signup`, `/unsubscribe`, `/optout`, and `/verify-mobile` (members).
- [x] **7. Terms, Privacy, page not found, error page.** `/terms`, `/privacy`, `not-found.tsx`, `PageErrorBoundary.tsx` and `global-error.tsx`. PDF 232. Also the messages without a connection on `/forgot-password`, `/verify-email`, `/set-password` and `/complete-signup`.
- [x] **7b. New pages** `/how-speed-dating-works` (PDF 123 to 156, except 141), `/speed-dating-over-40s-sydney` (167 to 183), `/about` (184 to 190), the links to them (26, 34, 53, 62, 89, 214, 218), `src/app/sitemap.ts` and the Meta Pixel's list. **On hold:** `/valentines-day-speed-dating-sydney` (157 to 166), its links (35, 62, 218) and its bar (220): ask the user before building it.

Members
- [x] **8. Upcoming Events, My Match History** `/events` for members, `/matches`. PDF 74, 75, and 231 for My Match History.
- [x] **9. Feedback, Tell A Friend** `/feedback`, `/tell-a-friend`. PDF 231.
- [x] **10. My Account** `/account`, `/account/edit-profile`, `/account/change-password`, `/account/finish`, `/account/unsubscribe`.
- [x] **11. Booking and the night** the booking part of the event page, `/events/[event]/booked`, `/events/[event]/checkin` (check-in, rating, results). Looks and text only: no payment testing (answer 8).

Admin (Gil, and franchisees where marked F)
- [x] **12. Dashboard** `/admin` F, and the messages for people who aren't staff. The header and menu were done in batch 1.
- [x] **13. Events** `/admin/events` F, `/new` F, `/[event]` F, `/[event]/edit` F, `/admin/events/series/[series]` F.
- [x] **14. Bookings** `/admin/events/[event]/bookings` F, `/bookings/new` F, `/members/new` F, `/checkin-qr` F, `/matches`.
- [x] **15. Blasts** `/admin/blasts`, `/new`, `/[blast]` (Preview, Send, History, Clicks), `/[blast]/edit`, `/admin/members/blast`.
- [x] **16. Members, Venues** `/admin/members` F, `/admin/members/new`, `/admin/members/[member]`, `/admin/venues` F.
- [x] **17. Social Ads, Ad Maker** `/admin/social-ads` F, `/admin/ad-maker` F. PDF 226 to 229.
- [x] **18. The rest** `/admin/discounts` F, `/admin/reports` F, `/admin/affiliates`, `/admin/franchises`, `/admin/event-types`, `/admin/seo`, `/admin/feedback`.
- [x] **19. Clean-up** old colours, fonts and unused styles, every page once more, the final lists.

Going live (the user, 29 December: new design, content and SEO, and a clean-up of the test records. Scripts for the live database are allowed from here on: a preview first, and the user runs them)
- [x] **20. Content and SEO.** `src/scripts/launchTexts.ts` puts the new words into the live database: see "Going live". In the code: the Privacy date, the picture shown when a page is shared, the old site's addresses, "Free" for an event that costs $0, Forgot password hidden from Google, and Gil's real photo on How speed dating works.
- [x] **21. The test records** behind Reports: `src/scripts/deleteTestEvents.ts`. And the three free events cost $0, without a code box (`launchTexts.ts`; the user's yes, 29 December).
- [x] **22. A rehearsal** of both scripts, in order, on a fresh private copy of the live database, and every page once more. No changes to the site.

Changes the user asked for before going live (30 December)
- [x] **23. The new logo and favicon** from `fastmatch-redesign/logo-final/fastmatch-logo-kit`: header, footer, error page, check-in poster, the Ad Maker's pictures, browser tabs and phones. Where the old heart stood above a message, the logo's two letters. The faint heart on the ads' ticket is gone.
- [x] **24. The emails and blasts** in the site's look, with the new logo. Not a word, link or subject changed.
- [x] **25. Photos on the homepage:** the user's banner, and three real event photos under Why FastMatch. The plus and minus of the questions sit in the middle of their circles.
- [x] **26. Phones:** every page looked at and measured for visitors, new users, members, Gil and franchisees.
- [x] **27. The last QA**, and the steps below brought up to date.

## The user's answers (28 December 2026)

1. Where the two PDFs differ, the content PDF wins. The homepage heading is "Speed dating in Sydney, face to face".
2. Remove the explainer video from the homepage.
3. Homepage: add "Where we meet in Sydney" and "Common questions". Leave out "Why speed dating instead of another app?" and "More than a match".
4. Keep today's four real photos under "What a night actually looks like", in the design's frames. The other photos are the kit's.
5. New pages are fine. Never create an event.
6. Leave out anything that waits for Gil, and list it after the batch.
7. New pages such as "How speed dating works" are fine, new events never. Whether they go on the Meta Pixel's list (`PIXEL_PAGES` in `src/lib/metaPixel.ts`) is ours to decide in batch 7b: read that file first.
8. **Payments: don't test them** (the user, 29 December). They work on the live site, and the redesign doesn't touch the payment logic. In batch 11 change only looks and text around it. If something there can't be done without touching the logic, leave it out and list it. Gil makes a real payment after the deploy. (The Stripe test keys the user added to the local `.env` that day do work, should they ever be needed. Never print a key. That test account sends its messages to the live site.)
9. The explainer video stays off the homepage. On 31 December the user asked for the new one on How speed dating works, and on 1 January 2027 for the homepage too: see the log.
10. The homepage's guest quotes: replaced on 28 December with the real couples' letters.
11. Our own wording on the homepage is fine: the three step titles, "Built on trust" and the two number tiles.
12. Going back before a page has loaded: fix it the best way. Done in batch 3 with `StalePageGuard.tsx`, see "Shared pieces".

## Gil's answers (28 December 2026, through the user)

- **Photos** under "What a night actually looks like": Gil is collecting real pictures. The user changes them by hand at the end. The caption (PDF 42) waits for them.
- **Couples' letters** (46 to 50): real, and we may use them. Done.
- **Contact** (batch 5): leave out venues and franchises (200, 201) for good. Gil finds venues in person and will send a blast about franchises. He answers as soon as he sees an email at gil@fastmatch.com.au: promise no reply time.
- **Refunds** (88, 147, 148): the user asked what the code does first. It's below, and the PDF's wording agrees with it, so use it as written (the user agreed on 28 December). A cancelled event is refunded. When an event moves, people are told the new date: don't promise a refund, and don't write "no refunds" for it either.
- **Terms and Privacy** (batch 7, item 232): "Fast Match" becomes "FastMatch", and "please advise the cameraman" becomes "please tell the photographer".
- **About page** (batch 7b): take the text from the old site's pages. `old-site-content/what-we-can-use.md`, beside this project, says what they support. "Hundreds of events" and "more than 200 in Sydney" are backed by the old booking records. No guesses. Gil's photo is `gil-photo/Gil.jpg`, beside this project: 344 × 386, so show it at about 170 px wide, no bigger than 200, unless a larger one arrives. Copy it into `public/photos`. The user will send a better one later (28 December): use this one until then. Don't mention the name Fast Date.
- **New content pages** are fine, new events never.
- **The old-address problem:** fixed on 28 December, before batch 5.

What the code does about refunds, for the wording:

- By itself, in full, to the card: an admin cancels the event (friends in the same payment too), the event fills up while someone is paying, or a friend on the booking couldn't be added. Everyone booked gets an email and an SMS when an event is cancelled. Cash and card at the desk are only listed, and Gil refunds them himself.
- By hand, by Gil, in Stripe: one person cancelling. Members have no cancel button, they email. "Cancelled – refunded" on the bookings page only records it. The $5 fee, the 7 days and the 48 hours for a transfer are in the Terms, not in the code.
- An event that moves (new date, time or venue): everyone booked gets an email and an SMS with the old and new details, and the email says to write to Gil if it doesn't suit them. No refund by itself.

## Decisions

- Say "events", not "nights". Only the button "Find your night" keeps it.
- "Australia's original", "pioneered" and "since 1999" become "Established 1999". The name in text is "FastMatch".
- "Verified members" becomes "Confirmed members". "Match by midnight" becomes "after midnight".
- An event's heading is built from its type, city and ages. The name typed in admin shows too when it says more than the ages.
- "inc one drink" shows only where the event has it.
- The homepage has the kit's three steps, worded from the PDF's six. Its age buttons show an event when at least half of its ages are in the group, or when it takes everyone in the group. A button with no events doesn't show.
- The homepage's "next event" is the first that isn't sold out, and that the member hasn't booked and could book. Since 1 January 2027 the first paid one, under "Coming up": see the log.
- Lists of events show "Booked in" or "Sold out" in place of the price, with "View event" as the button.
- The heading over the homepage's events names Sydney only while every listed event is there.
- The filters on Upcoming Events offer only the months, types and cities that are in the list, and one with a single choice doesn't show. So there's no City filter while every event is in Sydney.
- What a visitor chose there is kept with the page's place in the browser's history, not in the address: the Meta Pixel sends the address, and it would hold the age they typed. A link such as `/events?city=Sydney` still works.
- The small line over that page's heading is "Book a seat". The kit's "Speed dating · Sydney" would say the heading twice.
- Where a list is empty, use `NothingHere` in `layout.tsx`.
- Contact has the kit's four questions, with the PDF's answers 147, 151, 140 and 138.
- The Ad Maker's "Start from" texts use PDF 226 to 229.
- Admin lists stay as cards on phones.
- My Match History loses "Other events": the kit leaves it out, and PDF 231 does too. (On 6 October the user had chosen to keep it. They were asked again on 28 December and didn't object.)
- The menu says "How it works", as the kit writes it. It opens `/how-speed-dating-works` since batch 7b. The button of the same name at the top of the homepage still goes to the three steps further down, as in the kit.

- An event's page (batch 4): its button is "Book a seat" everywhere, as in the kit. Its heading is one `h1` in two sizes. The panel has no "Group size", and the text gives no number of people: maximums are private. "The same number of places for women and men" shows only when the two maximums are equal.
- "What to expect" doesn't show for an event without matches, or one that can't be booked any more (unless you're booked in).
- The bar at the bottom shows only to someone who can book. A visitor's button there goes on to log in, like the big one. A member's goes to the price panel, so they see the total first.
- "More events near your age": up to three others that can still be booked. A visitor gets the ones whose ages overlap this event's, a member the ones for their own age. "Can't make the 9th?" shows only to someone who could have booked it.

- Contact (batch 5): the kit's "Email" and "Replies" box is left out. The email address is in the lead, and we promise no reply time. The "Quick answers" open the matching question further down.
- Log in and Sign up (batch 5): the button to join is "Sign up for free" everywhere, as in the kit. The kit's "Every member confirms…" isn't used, because old members haven't all done it. The note over the sign-up form says "All fields are required, except the offers box", so nobody ticks marketing because they think they must. The words beside the two tick boxes are unchanged: they record what a member agreed to. "Male" is still chosen at first, as before.

- Password, email and unsubscribe pages (batch 6): they weren't drawn. A page with a form follows Log in, with the photo beside it. A page that only tells you something is one centred panel with the heart, a title and one button (`DonePage`). The PDF has nothing on them, so the words are today's, except new titles for what went wrong: "This link didn't work", "We couldn't confirm your email", "We couldn't finish signing you up".
- Unsubscribe keeps Gil's question word for word, and its two buttons as they were.

- Terms and Privacy (batch 7): only the name, "photographer" and the date changed. Their Google titles and descriptions stay, their built-in keywords are gone. Headings use the size of the event page's.
- Page not found: the big "404" is gone, as the kit's one-message pages have the heart, a title, a line and one button. Its button says "See all events", the kit's name for that link.
- No connection (batch 7): never blame the link. An answer that isn't the site's own (the error page a restarting server gives) counts as no connection too.

- New pages (batch 7b): they weren't drawn, so they use drawn parts: the homepage's step cards, icon list and question boxes, and the kit's photos. The button after the steps says "See all events", the kit's name for that link. About has no stock photos, as they'd look like pictures of our own events.
- About: Gil's quote is word for word from his signed page on the old site, without its claims about numbers. "..." marks what's left out. He's called "Founder of FastMatch" (his page says "CEO and Founder").
- Over 40s & 50s lists every upcoming Sydney event that takes someone of 50 (PDF 171). Since 1 January 2027 there's a page for each age: see the log.
- The new pages' Google wording is in their own files, not on the SEO page in admin: the PDF has it "in the code".
- Members' Upcoming Events (batch 8): the tables are gone, as in the kit. What they're booked into is a plum ticket, events for their age are cards, other events are rows. "View" is the title, "Book" is "Book a seat". The heading "Events you are currently booked into" stays (PDF 74), though the kit has none. The page title stays "Upcoming Events", not "Upcoming nights".
- The link under the lists says "Show events in other cities" (PDF 75), not the kit's "See events in other locations". It's on My Match History too, as before.
- My Match History (batch 8): the sentence "Here are your matches for the past 6 months:" became the kit's small line "Your last 6 months". "Date Matches" is "Date matches", as in the kit. An event without results yet says "Today", not the kit's "Tonight", as some events are in the day. Only the latest event without matches has the kit's "See all events", so the link doesn't repeat.
- Feedback and Tell A Friend (batch 9): the kit's button names, "Send feedback" and "Send invitation" (they were "Submit my feedback" and "Register friend"). The thanks take the form's place, in the site's own words. **Not** the kit's "Invitation sent. We've emailed Sam…": someone who is a member already gets no email, and the site never says who is one. The word "below" is out of Tell A Friend's first sentence, as the form is beside it.
- My Account (batch 10): "Your next event", not the kit's "Your next night". The kit's "Unsubscribe" row switches at once; ours still opens the page with Gil's question (his Q16). What a member still has to do is a card of its own, "Before you can book events" (our words), above Settings. "Not confirmed" is amber, as red is for errors. Staff see the same page without the offers, and a franchisee without Edit profile, so batch 18 has nothing left to do there.
- Someone imported without a mobile number is asked to add one on My Account, in the words of "Finish setting up your account". It said "We text a 6-digit code to ." before.
- Edit profile, Change password, Event news and offers, and Finish setting up weren't drawn: the form at the right and a photo at the left, like Log in. "You're all set" is the one-message page.
- After booking (batch 11): the kit's one-message page, for every answer the payment can give. It doesn't repeat the event's date and place, as before: the email and Upcoming Events have them.
- Check-in and choosing (batch 11) weren't drawn. Before and while checking in it looks like Log in, with the event's name in the small words over the title. The list is headed "Choose your matches", the words on the button that leads there. The number is a plum ticket with a lime tile, as for a booked event.
- The three answers in the pop-up look like radio buttons, as the kit asks, but are buttons: one tap answers and closes it, as before. With real radio buttons the arrow keys would answer at once. In the list they have My Match History's icons, and "Date" instead of "DATE".
- Gil's words there are untouched, "tonight" and "Click" included.
- "Upcoming events" as a button there is "See all events", the kit's name for that link.
- Dashboard (batch 12): the links are in the kit's four groups, not in the menu's order. "Create a new blast" and "New event" are links to pages that exist. A franchisee has the same page with only their own links, in the same groups, and no blasts.
- "Coming up" isn't drawn: a white card for each event with the lime date tile, the pill and the three links, "Bookings" first and full width on a phone. It says "Events today", not "tonight", as some events are in the day.
- The messages for people who may not see a page are the kit's one-message panel. "Browse events" there is "See all events".
- The admin's events list (batch 13): the kit's ten columns, with type under the name, city under the venue, and a word for each colour under the date. Once an event is closed that word says whether the results went. The colour key is above the table, as in the kit, and under the cards on smaller screens.
- Below 1190 px (where the menu folds too) the list is cards, two across on a tablet: the table no longer runs off the screen.
- Manage Event (batch 13): the kit's three cards of things to do. "Back to events" shows again at the end on phones only. Deleting, for an event nobody booked, looks like cancelling.
- New event and Edit event weren't drawn: the kit's Edit venue form, in two columns, with the photo and the options at the right. Both use the same boxes (`EventFields.tsx`). No "Cancel" button beside "Save changes": on an event it could be taken for "Cancel event". The link back is at the top.
- "Shows yellow instead of orange" on the form is "purple instead of orange", as the list's colours changed.
- Bookings (batch 14) weren't drawn: the kit's admin table from 1190 px, cards below that (two across on a tablet) with large buttons for the door. Checked in is pale green with a pill, cancelled and refunded are grey. "M" and "F" are written out.
- What a save or a check-in had to say shows on that person's booking. At the top of the page it was out of sight of someone further down the list.
- The bookings list says which event it is ("#52 · Speed dating, 29 to 45 years · Tue, 29 Dec, 7:00 pm"), as two can be on at once.
- Add a new booking and Add a new member: the kit's form panels, the people at the left and the payment at the right, or below on a phone. How full the event is reads "2 of 12 men", not "2/12".
- The check-in QR code holds the same address as before. It's drawn sharper, in the new plum, under the new logo. Only the poster is printed, on one A4 sheet.
- Matches and choices: the icons of My Match History beside "Date", "Friend" and "No", and the table is cards below 1024 px.
- Blasts (batch 15): the kit's table from 1024 px, cards below. Every blast is listed, without page numbers, as `page-map.md` asks. A blast's status is beside its name, with "Retired" when it isn't re-used.
- A blast's Preview is the kit's screen. Send, History and Clicks weren't drawn: choosing members at the left and sending at the right, and rows in one white card.
- Create blast, Edit blast and "Blast filtered members" share one form (`BlastFields.tsx`): the email's words at the left, venue, photos and links at the right. The tick boxes are "Send Email" and "Send SMS" everywhere, the names the site's own messages use.
- The email in the previews is the real one: old logo, old colours, red button. Emails stay as they are (`CLAUDE.md`).
- "Stop re-using blast" asks in a pop-up, like the other questions there. In a pop-up the button that does it comes last, at the right.
- The text editor's buttons are 44 px high with 16 px words. What it makes is unchanged.
- Members (batch 16): the kit's filters, figures, lilac strip and table, from 1280 px; cards below. The button is the kit's "Blast these filtered members". Enter applies the filters from any box. On a phone "Matching" isn't repeated: the line under the title says it.
- A member's page wasn't drawn: "Account and contact" at the left, what they did at the right, "Edit member" and "Delete member" at the top. Deleting asks in a pop-up. Things to put right are amber, only a bounced address is red.
- Venues: the kit's table from 1080 px, cards below, and the kit's form above the list. The kit's glass, beer and shop icons would need a kind of venue in the data, so a venue shows its own logo or picture, or the shop icon. "Create venue" hides while the form is open, as before: pressing it would empty the form.
- Social Ads (batch 17): the kit's cards, three across from 1280 px, two on a tablet. A problem with copying or deleting is said in the box that asked, or at that ad.
- The Ad Maker stays a page of its own (`ad-maker.html`, served by `ad-maker/route.ts`), so leaving it with unsaved changes always asks first. The route puts in the admin's header, menu and footer: Gil's twelve links or a franchisee's six.
- "Classic black & red" is "Dark mode" on screen. It's still `classic` in the saved ads and in the names of the downloaded files.
- The pictures follow the kit's (`ads/`) in all four sizes and both templates, drawn on a canvas as before, with every colour, highlight, size and box colour picked by hand. What the kit doesn't say:
  - A colour picked by hand that can't be read on the new background (Gil's yellow, on the light template) is kept, in a plum box. On the dark template a dark colour gets a white box. The editors do the same for light words, as they're white now.
  - A headline of one very long line, as in Gil's six ads, is set as two: where its style changes, or in the middle. The second is the accent line. An accent line underlined by hand gets the brush stroke as its underline.
  - No ages, venue or date: on the post the offer goes in the ticket, beside the code. The offer's label is small and bold, lime on the ticket and violet on the light background.
  - Very long texts get smaller, to 14 px, before anything is cut off.
- The Ad Maker's fonts are the site's own (`public/fonts`), not Google's. It draws nothing, and downloads nothing, until they and the logo have come.
- While the card with Save is out of sight, a bar at the bottom has it. The kit doesn't have one, but until now Save stayed in reach.
- The tools of a text box show while it's the one in use. Its colours are the kit's seven, then the older ones that aren't nearly the same. A saved ad keeps any colour it has.
- Batch 18: none of these pages were drawn. Discount codes, Affiliates and Franchises follow Venues: a table from 1080 px, cards below, the form above the list, and "Editing" on the one in the form. A click anywhere on a row still opens it. Event Types is a table at every width.
- Deleting a promotion or a franchisee asks in a pop-up, not in the browser's own box, and what goes wrong is said there.
- An affiliate's code on Discount codes has a link, "Affiliates", in place of Edit.
- Member Feedback has the same page numbers as Members, in place of "Page 1 of 3".
- Reports: the figures and the lilac strip of Members, then the table. On a phone a table scrolls sideways and its first column stays. Both charts are violet: lime can't be seen well on white. The months under them are short ("Sep 2026").
- On Reports, red is only for a loss. Commissions and expenses have their minus sign, in ink.
- YouTube is out of the Privacy Policy, as the new homepage has no video (the user, 29 December). If the video comes back, so do those words: "YouTube (the video on our home page, which YouTube provides under its own privacy policy)", after Cellcast. (The video on How speed dating works, 31 December, is on our own server, so they stay out.)

Wording for events (PDF 66, 76, 77, 80, 81):

- Title: `[Type] [city], Ages [45–60], [Tue 23 Feb] | FastMatch`. Drop "| FastMatch" when it passes 60 characters.
- Description: `[Type] in [city] for singles aged [45] to [60]. [Tuesday 23 February 2027], [7pm], [venue], [suburb]. [$49 inc one drink]. Book online.`
- Heading: `[Type] in [city], Ages [29] to [45]`, and under it `[Wednesday 3 March, 7:00 pm] · [venue, address, city]`.
- Cards: `Ages [45] to [60]`.
- The suburb is what follows the last comma of the venue's address, or the city when there's no comma.
- `autoEventSeo` in `src/lib/seo.ts` is also used by `EventSeoFields.tsx` and `src/scripts/seedSeo.ts` (locked: check it still compiles and behaves). Its tests are in `src/lib/__tests__/seo.test.ts`. `earlierEventSeo` keeps the wording from before batch 4, so a box that was filled with it still follows edits to the event.

## More than looks

Small code changes the design needs. Each is reported in its batch.

- 1: the header shows the member's initials (done). `/#how-it-works` scrolls to its section (done).
- 2: the homepage loads upcoming events, and `/events` reads its first view with the same function, `src/lib/upcomingEvents.ts`: the rules of `GET /api/events`, read only (done).
- 3: the filters work in the browser, on the list the page already loads (done). A guard for pages that load late, on the whole site (done).
- 4: "More events near your age", from the list the site already has (read only), and whether the two maximums are equal. The new Google wording and its tests. The admin event form shows that wording in grey, so it's given the venue's address, the cost and the offering (done).
- 5: Show and Hide on the password boxes of Log in and Sign up. "Send another message" on Contact, which empties the form. Links from the quick answers to the questions. After sending, the thanks scrolls into view on a phone. `autoComplete` hints, so browsers fill in the right details (done).
- 6: Show and Hide on every password box, and `autoComplete` hints (the texted code too). What the page says after unsubscribing is drawn by the page, not by `UnsubscribeChoice` (done).
- 7: the error page, and what catches a broken page (`PageErrorBoundary.tsx`, `global-error.tsx`). "Try again" on the email link, the welcome link and finishing sign-up, when there was no connection (done).
- After 7: forms keep what was typed before the page had started. Until then a blank email could be sent, or "Male" for someone who chose Female. An old fault, corrected with the user's yes (done).
- 7b: Over 40s & 50s reads the upcoming events with the homepage's function (read only), and picks them with `forOver40sInSydney` (done).
- After 7b: event cards load their page afresh, and `KeepPlace.tsx` keeps the place in the list (done).
- 8: the member's first name in the greeting, from their own account. A member's bookings are asked for together with the events, not after them, so the page doesn't jump. `KeepPlace.tsx` keeps the place for every link on the page, and holds back Safari's own late scroll (done).
- 10: the next booking on My Account, from the existing `/api/account/bookings`. Show and Hide on the password boxes, and `autoComplete` hints. With no connection, My Account and Event news and offers say so and offer Try again, where they said "Your session has expired"; Log out says so too, where it turned for good (done).
- 11, the event's page: correcting the discount code or a friend's details takes the last refusal away. Without a connection the code's "Checking…" stayed for good, and nobody could book: now it says so and tries again by itself (done).
- 11, check-in: without a connection the page said "Please log in", and "Checking in…" and "Submitting…" turned for good. Now it says so and can be tried again; what was chosen is kept in the phone, as before. "Your matches could not be submitted" stays on screen: the list refreshes itself every 25 seconds, and that used to clear it. Each step opens from its top (done).
- 11, pop-ups: Tab stays inside every pop-up, as the kit asks. The rating pop-up is the shared `Modal.tsx` now, and its Tab rule came with it (done).
- 13, on the admin's event pages: without a connection the pages said "Loading…" for good, and so did the buttons (Create, Save, Duplicate, Close, Cancel, Delete, and the series' three). Now they say so and can be pressed again. An event that doesn't exist says so too. A photo that finishes uploading no longer undoes what was typed meanwhile on Edit event (done).
- 13, every form in the admin: a click on a label goes to its box, screen readers can name the box, and a box with a mistake turns red ("Please check the highlighted fields" had none highlighted) (done).
- 14: without a connection the bookings list, Add a new booking and Add a new member said "Loading…" for good, and their buttons (Save, Add, Create) turned for good. Now they say so and can be pressed again. Searching for a member without a connection said "The member is not registered yet", an invitation to add them twice. Now that shows only when the site really found nobody. Show and Hide on a new member's password (done).
- 15, no connection: the blast pages said "Loading…" for good, and so did Save, a photo's upload and the list of blasts. Pause, Cancel, Duplicate and "Stop re-using" did nothing and said nothing. Now they say so. "Cancel this send?" stays open until it has worked (done).
- 15, sending twice: when the connection drops just as a blast starts, the page said "could not be sent … try again", though it may be going out. Now it says that, and to check its history first. History never says "No sends yet" when it only couldn't ask (done).
- 15, "Blast filtered members": when a blast couldn't be loaded, the last one's words stayed in the form under the new one's name, and Save or Send would have put them over it. Now the form waits for the blast. Its last check shows the text message too, as on a blast's own page (done).
- 16, no connection: these pages said "Loading…" for good or showed an empty list, and so did their Save, Create, Delete and Duplicate buttons. Now they say so and can be tried again. When a new filter can't be loaded, the old list goes too: "Export CSV" and "Blast" already had the new filter, so they didn't match what was on screen (done).
- 16: after deleting a member the list is loaded afresh. With `router.push` it didn't open about 1 time in 24, on the old site too, and left the page of someone who's gone. After the change it opened 24 times of 24 (done).
- 16: a member who doesn't exist, or a franchisee's login, broke the page. Now it says so. An empty Members list on a computer says "No members match this filter" (done).
- 17, the Ad Maker: its drawing code is new. `route.ts` puts in the header, menu and footer. The staff's menus moved out of `SiteChrome.tsx` into `src/components/staffMenu.ts`, for both. `newEventDesign` in `src/lib/socialAd.ts` starts with "Established 1999" (PDF 226) (done).
- 17, no connection: Social Ads and the Ad Maker say so and can be tried again. An ad that couldn't be opened left a form that couldn't be used, with one small line. The upload box can be reached with the keyboard (done).
- 18, no connection: these seven pages said "Loading…" for good, and so did Generate report and an event's report. Now they say so and can be tried again. The Save buttons wait while they save (on Discount codes a second press sent it again). An old error no longer shows in the next code's form (done).
- 18, Reports: choosing another event quickly could show the first one's report. Printed on upright paper, "Commissions due to affiliates" lost its last column, "Commission due". Both corrected. Enter in a filter's box generates the report (done).
- 18, the blast editor, with the user's yes: a text size can be changed again. In Chrome the first one stayed (done).
- 19: the next page after a save in the admin, see "Seen on the way" (done).
- 17, two old faults in the Ad Maker: in Chrome a text size couldn't be changed a second time, and the zip's files came in any order. Both corrected (done).

## Left out, waiting for Gil

The questions are on the last page of the content PDF.

- PDF 42 (caption under the event photos), until the new photos are in.
- The Valentine's page and its bar (157 to 166, 220).

Also left out:

- PDF 223 to 225: the words of the emails and SMS, which this job doesn't touch.
- PDF 100 and 101: these messages are inside the booking logic.
- Group sizes such as "up to 12 people" (6, 84, 126, 141, 164). The site keeps maximums private, and one event has 15 places. The homepage leaves the number out. Do the same in batches 4 and 7b.
- PDF 27 to 31 and 43 to 45, two homepage sections (answer 3). 19, the video on the homepage (answer 2), until 1 January 2027: see the log. 32, 33 and 36: the age buttons do that job.
- PDF 141, "How many people will I meet?": without a number there's no answer to give, so the question is left out.
- PDF 200 and 201, venues and franchises on Contact (Gil's answer).
- The Ad Maker's four sample photos in the design. The page keeps its own four: the saved ads point at them, and `docs/ad-maker.md` says to keep the photo choice as it is. More photos would need a change in what an ad may save (`img` in `src/lib/socialAd.ts`). "Upload your own" takes any photo.
- Of the SEO plan of 23 December, still to come: a review link in the results email (Gil has to choose where), when an event ends and links to Facebook and Instagram in Google's details (Gil's answers), "not found" (404) for events that don't exist, and taking the keywords boxes out of admin (the plan has these two for after the launch).

## Questions

For the user

Later (the user, 28 December: first the design, the content and SEO)
- Valentine's events in 2027? The user will come back to it. Until then no Valentine's page (batch 7b).
- The free events cost $0 from the go-live on (the user, 29 December): "Free" everywhere, no code, no code box.
- **Both free codes work on the $49 events too, until 4 February** (tried on a private copy): FMFEBFREE and FMDCFREE have no event type set. Gil ends them in admin.
- Gil's next email to old members, edited on 29 December and not sent yet, says "Use code FMDCFREE" and "Australia's original speed dating pioneers", and its "BY POPULAR DEMAND!!" links to google.com. His saved ads name FMFEBFREE. Told the user.

For Gil
- The Ad Maker's "Start from" texts offer the codes FMOLD50, FMNEW25 and FMDC25 (his own, from November). None of them existed on 27 December. Make them, or leave the code out of such an ad.
- Still open in the content PDF: 1 (finish time, coming late), 2 (hosts), 3 (same number of places every time), 4 (the venues), 8, 9. They only add detail. 5, 6, 7, 11 and 13 are answered. 10 is about an email, not this job.

## Going live

The steps in order. The user pushes, deploys and runs the scripts. Nothing here changes the database's structure, the server's settings or the packages. The live copy of 29 December (its numbers match) was used for all of this. Gil isn't editing anything until it's done.

**Before the deploy**

1. **Gil reads the About page** (`/about`): the story, his quote, his full name, "Founder of FastMatch" and his photo. The PDF asks for his yes to every sentence.
2. The Privacy Policy's date is set to 30 December 2026, the user's choice.

**The deploy:** merge `redesign` into `master` and push. (Nothing was added to `master` since the branch began, checked 29 December.)

**Right after it, on the server**

3. **A backup of the database.** Only that can bring back what step 5 deletes.
4. **The new words, and the free events' price:** `src/scripts/launchTexts.ts`, first the preview, then `--confirm`. 53 changes: Google's wording of the five pages and five events (emptied, so the site writes it), the names of five event types, both venues, the seven listed events' descriptions, and $0 and no code box for 41, 37 and 46. All of it is in `src/lib/launchTexts.ts`, old and new. No date, time, venue, photo, booking or number of events changes. It stops if something isn't as it was on 29 December, and `--undo` puts it back.
5. **The test records:** `src/scripts/deleteTestEvents.ts`, the same way. The 25 events from 30 August to 12 December, with 87 bookings, 126 choices and 30 matches, the four test messages in Member Feedback, and the event type "testtest". Every account stays (the user), and so do both paid bookings on coming events: $39 on event 37, the one the user named, and $29 on event 42, paid live by an old member on 7 December. The user is to look at that one. Reports then shows 0 until the first event has happened, on 27 January.
6. **In admin, Discount codes:** end FMFEBFREE and FMDCFREE, or they make the $49 events free until 4 February.

**Then**

7. Open the site as a visitor, a member and in the admin. A tab that was open before the deploy has to be refreshed. The old icon can stay in a browser's tab for up to four hours (Cloudflare tells browsers to keep it that long): a private window shows the new one. Send a test of any blast to yourself, to see the new email in a real inbox.
8. **Gil makes a real payment** on a $49 event and refunds it. The Meta Pixel's Purchase should show in Events Manager.
9. **Social Ads:** `src/scripts/fixAds.ts`, first the preview, then `--confirm`. All six of Gil's saved ads gave the code FMFEBFREE, which has ended, and said "Australia's original speed dating pioneers". The one about the three free events gets new words, the other five are deleted (`src/lib/oldAds.ts`). Then open that ad once, for its new small picture, and download it. Don't press "Update the ad" there: it adds one event's details to an ad for three. (Run on 30 December. The user then wanted the five back with the right words: `src/scripts/relaunchWords.ts` makes them again from their events as they are, "free" only at $0, and also puts Gil's three "We're back!!" blasts right.)
10. **Search Console:** send `sitemap.xml` again. It has three new pages.
11. New Valentine's events: leave their three SEO boxes empty, and write a description of their own.

12. **The new logo on other sites**, once the site is live. The files are in `fastmatch-redesign/logo-final/for-other-sites`, with the logo of 31 December ("match" in lime): `fastmatch-profile-picture-1080.png` (square, the letters fm on white, with room for a round crop), `fastmatch-logo-for-stripe.png` (wide, see-through, without the tagline) and `fastmatch-logo-on-white.png` (wide). The README there has the steps too.

    | Where | What to do |
    |---|---|
    | Stripe | Settings > Business > Branding. Icon: the square picture. Logo: `fastmatch-logo-for-stripe.png`. Brand colour #5B1A99, accent colour #F7F3FB. Then its Checkout page: button colour #D6293F, background colour #F7F3FB. Look at the preview, then save. It shows on the payment page, receipts and invoices. |
    | Google Search | It takes the favicon from the homepage by itself. To hurry it: Search Console, inspect `https://fastmatch.com.au/`, Request indexing. It can take days or weeks. |
    | Google Business Profile, if Gil has one | Photos, Change logo: the square picture. (Google wants 10 KB or more, so not the kit's 512 px icon.) A new cover photo too, if the old one has the old logo. |
    | Gil's email account | Its profile picture, and the logo in his signature. |
    | Facebook page, Instagram, Eventbrite, Meetup | Profile picture: the square one. Cover pictures and old posts with the old logo: new ones from Social Ads. |
    | Social Ads | Step 9: a saved ad gets the new logo when it's opened and saved. |

**The words in the emails are as they were** (PDF 224 and 225; the user, 30 December: no content changes), except the invitation from Tell A Friend, which has the PDF's words (223) since the user asked for it later that day. Blasts filled in from a free event say "Cost: Free". Three of Gil's "We're back!!" blasts said "Australia's original speed dating pioneers" until `src/scripts/relaunchWords.ts`.

Seen on the way, left as it is: a link that brings a discount code (`?code=`) to an event without the code box can't be booked from ("Discount codes can't be used for this event"), as before the redesign. None of the sent emails has such a link.

## Shared pieces, from batch 1

| Piece | Where |
|---|---|
| Colours | `SITE_PALETTE` in `src/lib/brand.ts`, for the site and the emails |
| Emails and blasts: the card, logo, button, boxes, footer | `src/lib/emails/layout.ts`. The blast editor shows a heading and links the way the email does (`RichTextEditor.tsx`): change both together. |
| Sizes, corners, shadows | `tailwind.config.ts`: `text-h1`, `text-h2-admin`, `rounded-card`, `shadow-card` and so on |
| Focus rings, card hover, `.admin-table` | `src/app/globals.css` |
| Icons | `<Icon name size />` in `src/components/Icon.tsx` |
| Logo files | `public/brand/`. In a header: `HeaderLogo` in `src/components/site/HeaderLogo.tsx`. Emails have a PNG on white, `fastmatch-logo-email.png`. `public/logo.png` is only for emails sent before 30 December 2026: keep it. |
| Room for a finger round a small link | `tap-room` in `src/app/globals.css` |
| An email address that wraps after the @ | `src/components/site/EmailText.tsx` |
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

From batch 3:

| Piece | Where |
|---|---|
| Keeps a page the visitor has already left from showing up later | `src/components/StalePageGuard.tsx`, with its rule in `src/lib/pageAddress.ts`. Next 15 puts a late page on screen without looking at the address. If the site ever gets a folder such as `@slot` or `[...x]`, the rule's test fails: look at it again then. Next 16 makes this check itself, so delete both files after moving to it. |
| The filters' rules | `src/lib/eventFilters.ts`, with tests |
| An event with what the filters look at | `listedEvent()` in `src/components/site/EventGrid.tsx` |
| Search box with a magnifying glass | `SearchInput` in `src/components/site/form.tsx` |
| "There are no events listed right now." | `src/components/site/NoEvents.tsx` |

From batch 4:

| Piece | Where |
|---|---|
| An event's page: its layout | `src/components/site/EventDetails.tsx`. `EventPreview.tsx` draws it on the server for visitors, `EventPage.tsx` with the booking in it. Change both together, or the page jumps while it loads. |
| A bar at the bottom of the screen | `BottomBar` in `src/components/site/layout.tsx` (the homepage uses it too) |
| Other events for the same ages | `MoreEvents.tsx`, `eventsNearAge()` in `src/lib/eventDisplay.ts` |
| "See all events" | `AllEventsLink` in `src/components/site/EventGrid.tsx` |

Every link to an event's page is an ordinary link, which loads the page afresh: `fullLoad` on `ButtonLink` (`button.tsx`). With Next's own link about 2 clicks in 100 did nothing on a busy computer (the old site too), and between two events' pages about half: React 19.2 can miss that the next page is ready, until something else on the page changes. After the change: 0 of 480. Do the same for any new link to an event. A page with such links needs `<KeepPlace />` (`src/components/site/KeepPlace.tsx`) in the part that loads last, or Back loses the place in the list. Check: `node back.cjs`.

From batch 5:

| Piece | Where |
|---|---|
| Two columns with small words above the title, a photo beside the form, a larger title | `eyebrow`, `photo`, `largeTitle` on `SplitLayout` in `src/components/site/layout.tsx` |
| A form panel's title, with a note | `FormTitle`, same file |
| What takes a form's place once it's sent | `SentCard`, same file |
| Password box with Show and Hide | `PasswordInput` in `src/components/site/form.tsx` |
| A link at the right of a field's label | `aside` on `Field`, same file |
| A question that a link can lead to | `id` on the items of `Questions.tsx` |

From batch 6:

| Piece | Where |
|---|---|
| A page that only tells you something: heart, title, a line, one button | `DonePage` in `src/components/site/layout.tsx`. `problem` for bad news, `busy` for a spinner while something is checked. `text` can be several `<p>`. |
| The photos beside the forms | `src/components/site/photos.ts` |

From batch 7:

| Piece | Where |
|---|---|
| A page of long text: title, one column, `H2`, `P`, `Ul` | `TextPage` in `src/components/site/text.tsx` |
| The error page | `src/components/site/ErrorPage.tsx`. `PageErrorBoundary.tsx` shows it inside the header and footer, `src/app/global-error.tsx` when the whole site breaks (an event's page, or anyone logged in, while the database is away) |
| The font | `src/app/font.ts` |

Don't add a `src/app/error.tsx`. In Next 15.5 its code is one more file the page waits for, and when that came late React drew the page twice (error 418, 29 of 180 loads on a busy computer; 0 without it). Check with `node late-code.cjs`.

After batch 7:

| Piece | Where |
|---|---|
| Keeps what's typed, ticked or chosen before a slow page has started | `src/components/site/useKeepTyped.ts`, used by `Field`, `Checkbox` and `RadioCards`. A form box outside those three needs it too. The admin's own fields (`ui.tsx`) don't have it. |

From batch 7b:

| Piece | Where |
|---|---|
| Common questions and answers, in the same words on every page | `ANSWERS` in `src/components/site/answers.tsx` |
| Points with an icon in a lime circle | `src/components/site/Points.tsx`, on the age pages; `wide` puts them in two columns. The homepage has its own. |
| A link on its own line, with an arrow | `ArrowLink` in `src/components/site/button.tsx` |
| A page's title with a photo beside it | `photo` on `PageHero` in `src/components/site/layout.tsx` |
| Questions under smaller headings | `heading` on `Questions.tsx` |
| "No events", in other words | `title` on `NoEvents.tsx` |

`src/lib/__tests__/publicPages.test.ts` fails when a typed fact stops matching the code or the Terms ($10 off, five friends, 6 months, the refund rules).

From batch 8:

| Piece | Where |
|---|---|
| The plum ticket of an event the member is booked into, with check-in | `src/components/site/BookedTicket.tsx` |
| Events in rows | `src/components/site/EventRows.tsx` |
| A card with two links (view, and book) | `bookHref` on `EventCard` |
| A member's events, split by age, and their bookings | `src/components/site/useMemberEvents.ts` |
| "Show events in other cities" | `src/components/site/OtherCities.tsx` |
| A page's title with something at the right, or under it across the page | `aside`, `children` and `wideLead` on `PageHero` |
| The date tile in lilac, or larger | `tone`, `large` on `DateTile.tsx` |
| Pale greens: a friend match, a row you're booked into | `lime-tint`, `lime-pale` |

From batch 9:

| Piece | Where |
|---|---|
| A notice with another icon | `icon` on `Notice` in `form.tsx` |
| A lower photo beside a form, where there's more above it | `low` in `photos.ts` |

From batch 10:

| Piece | Where |
|---|---|
| The title's side as tall as the form's, without a photo | `fillIntro` on `SplitLayout` |
| A status pill: lime, amber or lilac | `Status` in `src/app/account/page.tsx` |

From batch 11:

| Piece | Where |
|---|---|
| Someone's details in rows: "Mobile", and their number | `DetailRow` in `src/components/site/layout.tsx` |
| A pop-up, for members too | `src/components/Modal.tsx` |

From batch 12:

| Piece | Where |
|---|---|
| The top of an admin page: title, a line of help, buttons at the right | `TitleRow` in `src/components/ui.tsx`. Use it on every admin page (13 to 18). |
| A one-message panel inside the admin's frame | `inside` on `DonePage` and `MessagePage` in `src/components/site/layout.tsx` |

From batch 13:

| Piece | Where |
|---|---|
| The colours of event rows, the visibility pill, places taken with a bar | `src/components/admin/eventLook.tsx`; the colours are `row` in `SITE_PALETTE` |
| Label, box and error tied together; a tick box with help; the panel of a form | `Field`, `Tick`, `FORM_PANEL` in `src/components/ui.tsx` |
| A notice in green, amber or red | `tone` on `Notice` in `src/components/site/form.tsx` |
| Amber and red pills | `tone` on `Badge` in `ui.tsx` |
| Cards instead of a table below a certain width | `useNarrowerThan()` in `src/lib/useMediaQuery.ts` |
| "Showing 1–10 of 38 events" | `things` on `Pagination.tsx`. "First", "Last" and "Go to page" show from eight pages on. |

From batch 14:

| Piece | Where |
|---|---|
| "We couldn't find that event" (or blast), or no connection, on an admin page | `src/components/admin/Gone.tsx` |
| Loading the event an admin page is about | `src/components/admin/useAdminEvent.ts` |
| How they paid, how much, checked in | `src/components/admin/PaidFields.tsx` |
| A new member's boxes, without a card of their own | `src/components/NewMemberFields.tsx` |
| An icon, a number and what it counts: "4 Checked in" | `Figure` in `src/components/ui.tsx` |
| The admin's lower search and password boxes (48 px) | `low` on `SearchInput` and `PasswordInput` in `src/components/site/form.tsx` |
| A lime pill, and a table's small button | `tone="lime"` on `Badge`, `size="sm"` on `Button`, in `ui.tsx` |

Cards in a grid need `grid-cols-1` on phones, or a very long name makes the page too wide.

From batch 15:

| Piece | Where |
|---|---|
| A blast's status and "Retired" pills, its icon, its text message, SMS credits | `src/components/admin/blastLook.tsx` |
| The status pill beside a page's title | `pills` on `TitleRow` in `src/components/ui.tsx` |
| The answers at the bottom of a pop-up | `ModalActions` in `src/components/Modal.tsx` |
| An email in its lilac frame | `src/components/EmailPreview.tsx` |

From batch 16:

| Piece | Where |
|---|---|
| Rows in one white card (`ROWS`, `ROW`, `ROW_NAME`), a number in a round pill (`CountPill`), something under a figure (`children` on `Figure`) | `src/components/ui.tsx` |

From batch 17:

| Piece | Where |
|---|---|
| The admin's menu for Gil and for a franchisee, and the footer's links | `src/components/staffMenu.ts` |
| The Ad Maker's copy of the header, buttons, boxes and notices | the styles at the top of `src/app/admin/ad-maker/ad-maker.html`: change them there too when the site's look changes |

From batch 19: `openAfresh` in `src/lib/openAfresh.ts`, for the next page after a save in the admin.

From the video, 31 December 2026 and 1 January 2027: `src/components/site/Video.tsx` is our video with its drawn cover, on How speed dating works and the homepage. Its files are in `public/video`: two MP4s, `.svg` (the cover) and `.vtt`. `WatchButton.tsx` is the homepage's "Watch how it works". `focus-ring-within` (`globals.css`) is the focus ring round a box that cuts off what's in it.

From batch 18:

| Piece | Where |
|---|---|
| A list with its form above: "Editing", a click on the row, Active / Starts / Ended, the locations' tick boxes | `src/components/admin/listLook.tsx` |
| Men and women, with the bar | `src/components/admin/GenderFigure.tsx` |
| A table that scrolls and has nothing to press in it | `label` on `TableCard` in `src/components/ui.tsx` |
| Tables on paper | the end of `.admin-table` in `src/app/globals.css` |

### Old names

All gone in batch 19: the colours `coral`, `cream`, `green` and `green-dark`, and the photos `p2_couple_table.jpg` and `p3_greens_omar.jpg` (no page used them, nor anything in the copy of the live database of 27 December).

### Colours still typed in the code

None in the admin. The colours in `RichTextEditor.tsx` belong to the emails, and those in `ad-maker.html` to the pictures: leave them.

### Seen on the way

- Done, 28 December, with the user's yes: someone who logged in on the way to an event's **old** address got an empty page, and the browser asked for it again and again (on the live site too). Inside the site the page now shows "Loading…" and opens the current address with one full page load (`src/components/MoveOn.tsx`). Direct visits keep their permanent redirect. Check: `node late.cjs http://localhost:3102 moves`.

- Done in batch 19, with the user's yes: after a save, a copy or a delete the admin opens the next page with a full load (`src/lib/openAfresh.ts`), and the button stays busy until then. Measured 24 times each on 12 kinds of saves: 288 of 288 opened. With `router.push` 264 of 264 did too, so the fault is much rarer there than the 1 in 24 seen after deleting a member. But a quick second press on Save saved twice (two events, for a new one), and now it can't.

### Later, as its own job

- Next 16. It drops the need for `StalePageGuard.tsx`. It's a big update with its own changes, so not during the redesign.

## Running the tests

The tools and their steps are in `fastmatch-redesign/test-tools`, beside this project: read its `README.md`. They copy the project to a scratch folder and run it there with a private MySQL server that has no real members and no email, SMS or Stripe keys. Never test on `fastmatch_dev`: it holds real members.

Each batch: `npx tsc --noEmit`, `npm test`, the build, `lint.sh`, `a11y.cjs`, then the pictures at 390, 768 and 1440 px, and `iphone.cjs`. `gallery.cjs` saves them in `fastmatch-redesign/screenshots/batch-N` with a page to scroll through. `phone.cjs` measures every page for use with a finger.

## Log

**A page for each age, and the details for search engines, 1 January 2027.** The user's two requests. Branch `structured-data-and-age-pages`.

- **Over 20s, 30s, 40s, 50s and 60s**, each at `/speed-dating-over-…s-sydney`. Over 40s keeps its address and its words (Gil's too) and only lost the 50s. The other four are new, with our own words: nothing in them that the site doesn't say already. They share a layout (`AgePage.tsx`), and no sentence, photo or title is on two of them, as Google treats near copies as spam.
- **Which events:** the ones in Sydney that take at least half of the ten years, or start at one of them (`src/lib/agePages.ts`). Before, Over 40s & 50s had every event that went to 50.
- **Photos:** the marble table pair went to Over 50s. Over 40s has the numbered tables at the top and Log In's pair below. We have no real photo with guests in their 60s: that page has the two pairs by candlelight.
- **Links to all five:** a row of their own in the footer, "Speed dating by age", and under the events on the homepage and Upcoming Events, in place of "Over 40s and 50s". Also in the sitemap and on the Meta Pixel's list, like the other public pages.
- **Structured data** (`src/lib/seo.ts`). Events had the name, start, venue, price, status and organiser already. New: the address part by part (street, suburb, state), the age range and whether it's free; the homepage names the site for Google ("WebSite"), and events point to the same company. `faqJsonLd.ts` gives the 18 questions on How speed dating works. Google stopped showing those in May 2026; Microsoft says such details help Copilot.
- **Left out, as we don't know it:** links to our pages elsewhere (`sameAs`: the Meetup group is gone, and nobody has given us the Facebook or Instagram address) and when an event ends (`endDate`).
- Checked with `ages-use.cjs` and `pixel.cjs` in the test tools, in Chrome's and Safari's engines, and with schema.org's validator: no errors. Google's Rich Results Test asks for a login: for the user, once it's live.

**The banner's event, and two photos, 1 January 2027.** The user's two requests. Branch `paid-banner-and-photos`.

- **Homepage banner:** the first paid event the visitor can still book, with its own photo, on the ticket and in the bar at the bottom (`bannerEvent` in `src/lib/eventDisplay.ts`). A free one only when no paid one is left. The events under it still start with the first one. Both say "Coming up" in place of "Next event", as free ones can come before it (the user).
- **Log In and Sign Up** have other photos, both from Gil's uploads. Log In's (`event-pair-red-candle`) is a middle-aged pair in the evening: the one before looked like lunch. Other guests on the sofa behind him were taken out, and its contrast is a little deeper. Sign Up's (`event-pair-laughing-blonde`) is a laughing woman at a speed dating table, with the name tag softened: in the one before, a man bent over right behind the pair. The pages that share them follow (`photos.ts`). `event-pair-laughing` is on no page now.
- **Every photo on every page was looked at** (`photos.cjs` in the test tools). All are from FastMatch's own events, except the photo of the 9 March event, which looks like a stock photo. It's in admin, so the user or Gil can change it there.
- Seen on the way, and put right: the letters' font came late, which made the couples' cards 95 px shorter on a phone. So a direct link to `/#how-it-works` landed a little under the header in 2 of 60 first visits. The font loads with the page now.

**Other photos on Sign Up and Over 20s, 2 January 2027.** The user's choice. Sign Up has `event-pair-red-hair` (their `uploads/register.jpg`, with the camera's red taken out of her eyes: `fastmatch-redesign/red-eye-fix-2-jan`), in place of `event-pair-white-top`, which is on no page now. Over 20s has Log In's `event-pair-blue-tie` at the top. The homepage keeps `hero-pairs-at-long-tables` for when no event has a photo.

**Social Ads in the admin's menu, 2 January 2027.** The user's request. With thirteen items the staff's menu bar starts at 1280 px (before 1190: narrower screens have the menu button), and its items have 1 px less on each side. The Ad Maker's own copy of the header follows (`ad-maker.html`). Franchisees have it in their menu too. On About, "From Gil's letter on our earlier website." is gone from under his words (the user).

**The event card, and the photos beside Log In and Sign Up, 2 January 2027.** The user's design (`fastmatch-redesign/final-design/event-card-a1`) and their own two photos. Branch `event-card-a1`.

- **The card** (`EventCard.tsx`), everywhere it's used: the homepage, Upcoming Events, the age pages and "More events near your age" (the user said yes to all). The date, time and suburb moved from the photo to a white panel over its lower edge. The street is no longer on the card, but the search on Upcoming Events still finds it. Of the description only the first sentence shows (`firstSentence` in `src/lib/eventDisplay.ts`).
- **Not in the design, kept from before:** "Booked in" for a member, an event's own name under its ages, and "(Sydney time)" for a reader elsewhere. "View event" has no arrow, as before (the design's file had one).
- **Log In and Sign Up** have photos of their own now: `event-pair-blue-tie` and `event-pair-white-top`, made from the larger originals on the old site, with the name tags softened (`fastmatch-redesign/login-signup-photos-2-jan/make.cjs`). The pages around them (Forgot password, Check-in, Edit profile and so on) keep the two from 1 January.

**The homepage's sections, 1 January 2027.** The user's design, given as a picture and a list of classes. Branch `homepage-couples-venues`. Nothing else on the homepage changed, nor on any other page.

- **"Couples who met at FastMatch"** comes before "How FastMatch speed dating works". It's on mist now and how it works on white, so the two colours still take turns.
- **"Built on trust"** is the lower part of "What a night actually looks like", with its four points in two columns. Gone: the four number boxes (1999, 5 min, Midnight, Mutual), two photos of each section, the small violet labels and the "See all events" button there. Four photos in `public/photos` are on no page now (`p1_white_dress`, `p4_pink_shirt`, `gallery-woman-pink-top`, `gallery-pair-laughing`): the user wants them left.
- **"Where we meet in Sydney"** has each venue's picture from admin, and two links. `src/lib/venuePictures.ts` finds the venues by name and city and only reads. `VenuePhoto.tsx` shows the Venue image, or the Venue logo whole on white when there's no image, or the icon when there's neither or it won't load.
- "See events here" goes to plain `/events`: that page takes only a city from its address (`?city=`), not a venue or a search word. The user didn't want it built.
- Checked with `home-sections.cjs` in the test tools, in Chrome's and Safari's engines. Real iPhones are still untested. Pictures: `fastmatch-redesign/screenshots/homepage-couples-venues/index.html`.

**Log In's photo and the play buttons, 1 January 2027.** The user: the young pair beside Log In is now the middle-aged pair from The Greens, also at the top of Over 40s & 50s. The pages that share Log In's photo have it too: Forgot password, Set a new password, Change password and check-in. The play buttons are the main red instead of violet: on the video, and the small one in "Watch how it works". Branch `login-photo-red-play`.

**Smaller headings, 1 January 2027.** The user: smaller `h2`, `h3`, `h4`, based on the homepage's smaller `h1`. Only sizes in `tailwind.config.ts` changed, so every page follows. On a desktop, before and now: homepage sections 42, 36; the plum band 48, 42; sections of other pages 36, 32; titles of forms, pop-ups and one-message pages 28, 24; steps and form parts 24 (26 on the steps' cards), 22; cards 22, 20; small titles and questions 18, 17. On a phone the sections are 26 (were 30 and 28) and the plum band 27 (was 34). The bigger ones shrink by 13 to 14%, like the `h1`, the small ones less, or they'd be no bigger than the text under them. The `h1` of every page and the admin's own two sizes (32, 21) are as they were. Live the same day.

**The homepage's title, 1 January 2027.** The user's sizes: "Speed dating in Sydney" 52 px on a desktop and the red line under it 32 px, both smaller on a phone (31.6 and 19.6 px at 390). The title is on one line now at every width from 320 px, measured in both engines. Live the same day.

**Gil's ten changes, 1 January 2027.** Given by the user with seven pictures. Live the same day.

- **Homepage banner:** the next event's own photo, the same event as on the ticket, or its venue's when it has none (`HeroPhoto.tsx`). When nothing is left to book it's the first event's. Our own photo is only for when no event has one, or it won't load. Under the title, in place of "face to face.": "Real people. Real conversations. Real matches.", on one line at every width.
- **No stock photos any more.** Six went, from the design kit: Sign Up and the pages around it, both on Over 40s & 50s, Feedback and Event news, Tell A Friend, and the first one under "Built on trust". In their place, real event photos: two from the old site (`p3_greens_omar`, `p2_couple_table`, from Git), one that's on the homepage too (`p6_greens_floral`), and three of Gil's uploads. Only cropped, and the writing on readable name tags is softened, as on 30 December. Nobody has confirmed yet that the people in the photos agreed to be on the site.
- **Texts:** the six listed in `CLAUDE.md` under "Sources". The user's words, with slips of the pen put right ("events. to test", "friends. and increases", "comfortable. and you can", "five minute conversation").
- **"Not interested" in place of "No":** homepage, How it works, Over 40s & 50s, event pages, Privacy Policy, check-in (the pop-up and the list), and the admin's Matches and choices. The video's phone says it too: it was drawn again, and only that scene changed. The booking, friend's booking and reminder emails too: that one word, with the user's yes, as the words of the emails are on the don't-touch list (`checkInStepsHtml` in `src/lib/emails/eventEmails.ts`).
- Seen on the way, and left: since the "fm" letters went, the title on the booked page moves up 70 px when "Confirming your payment…" turns into "You're booked in!", because nothing takes the spinner's place.
- Every page compared with the live version at 390, 768 and 1440 px: no other word or position changed. The banner was tried with all seven live events' photos at five widths, and in every state (booked, sold out, no events, no photo, a photo that won't load). Checked in Chrome's and Safari's engines. Real iPhones are still untested. Pictures: `fastmatch-redesign/screenshots/gil-ten-changes/index.html`.

**The video at the top of How speed dating works, and on the homepage, 1 January 2027.** The user's design (`homepage-and-how-it-works-updated`), from which only the listed changes were taken.

- **How speed dating works:** the video in place of the photo, a red "See all events" under the lead, and the photo under "Common questions". The lead ends with "Watch the video, or read it step by step below." in place of Gil's "Here's what happens, step by step:". The plum block of 31 December is gone. The steps and questions are word for word as they were.
- **Homepage:** "How it works" at the top is "Watch how it works", which scrolls to the video above the three cards and doesn't start it. The heading and the whole video show together where the screen has about 850 px of height, and the whole video on lower ones. `/#how-it-works` and the menu work as before.
- **The video was drawn again with the very old logo.** Only the logos changed, and the sound is the same. The letters come from the old video's own still frames, each put where it is in the old logo file.
- **Captions are off** until someone turns them on (the user): they lie over some of the video's words.
- The cover is the design's drawing, 8 KB, straight away on How speed dating works and lazy on the homepage. The video loads only when it's pressed.
- Checked with `pages-use.cjs V` on both pages in both browser engines. Real iPhones are still untested.

**The very old logo, red admin buttons, smaller titles, 1 January 2027.** Gil's and the user's requests, three commits on `how-it-works-video`.

- **Logo and favicon:** the ones from before the redesign, in the header, footer, emails, check-in poster, Ad Maker and browser tab. Only soft pictures of that logo exist, so it's the real picture with its rough white edge taken out (`fastmatch-redesign/logo-final/very-old-logo`). On plum and in the dark ads "fast" is white. The "fm" letters above messages and empty lists are gone, with nothing in their place.
- **Buttons:** Send test email, Send test SMS, Apply filters, Generate report, Open, Use for this event, Make an ad, Check in, and Bookings on the dashboard are red, as on the old site.
- **Later that day,** with the user's yes: Sign Up in the header is red, and every heading has the shared size of its kind (`CLAUDE.md`, "Headings"). "Common questions" on Contact, "Events you are currently booked into", the titles of empty lists, the ages on a booked ticket, Manage Event on phones and the small headings changed.
- **Titles:** `h1` 34 to 48 px, the homepage's 40 to 60, the admin's 32, section titles 28 to 36 (homepage 30 to 42). Left as they were: the 28 px titles of one-message pages.
- Every page compared with the live version at 390, 768 and 1440 px: no other word changed. `titles.cjs` in the test tools measures every title: none is cut off, too wide or touching. Pictures: `fastmatch-redesign/screenshots/old-logo-buttons-titles/index.html`.
- **The logo files for other sites** (step 12 under "Going live") still have the newer logo.

**The video on How speed dating works, 31 December 2026.** The user asked for the new animated video there. It's in a plum block under the five steps, where the design kit has it, because Gil's opening line leads straight into them. Branch `how-it-works-video`, for the user to check and put live. Its title is PDF 19. Our own words: "Watch the video", "1 minute 17 seconds, with captions." and, for screen readers, "Play the video: How FastMatch speed dating works". Nothing else on the page changed, compared with the live version by script at four widths, nor on the other visitor pages.

- The files add 15 MB to the project. Only the picture (70 KB) loads with the page. The rest waits until someone presses play: 5 MB on a phone, 10 MB on a computer.
- `Video.tsx` has a violet play button of its own, as Chrome on a computer shows only a thin bar. Before the page's code runs, or without it, the browser's own controls are there.
- Two things that aren't obvious in it. Pressing play sets the video's address in the code: with `<source>` alone Chrome never says that nothing could be loaded. And the picture is behind the video as well, because Safari's engine takes the poster off as soon as play is pressed, which left an empty panel on a slow line.
- Without a connection it says so, and the button is back. When the line drops on the way, Chrome tries for half a minute first; then a press goes on from the same second.
- A unit test looks for the four files, and for words the captions may not have.
- Checked with `pages-use.cjs V` in Chrome, and in Safari's engine with the video in another format, as that engine can't play MP4 on this computer. **Not tested: a real iPhone.** The user also still has to listen to the place where a sentence was cut from the voice, 0:47 to 0:51.

**After the launch, 31 December 2026: the new logo colours, and Gil's text for How speed dating works.** The files of `fastmatch-redesign/logo-final/fastmatch-logo-kit-new` are over the ones of 30 December, with the same names and sizes: "match" is lime on white, and the favicon has no violet tile any more. The emails kept the logo of 30 December in `fastmatch-logo-email.png` until batch 7 of the colour update. Gil's words are on the page as he wrote them, with the spelling and punctuation put right and one correction: his "Matches will be sent out by midnight" says "after midnight", as the results go out after midnight and his own step 5 says so. His text says a host opens every event.

**Batches 23 to 27, 30 December 2026.** The user's list before going live. The emails: all 52 the site can send, and Gil's 21 saved blasts, made with the old and the new code and compared by script: the same words, links and subjects, and nothing too wide from 320 px. Phones: `phone.cjs` measures every page for every kind of user in both browser engines; it found some links too low for a finger, three mobile boxes with the wrong keyboard and a thin slider, now put right. Then every check of all the batches once more, on this version: each page, form, link and state for visitors, new users, members, Gil and franchisees, in Chrome's engine, the main ones in Safari's, and signing up, booking, checking in, choosing, matches and the admin's saves for real in the private database. All pass, with 901 unit tests. No payment was tested. No change in the locked places. Pictures: `fastmatch-redesign/screenshots/batch-27/index.html`. The checks' events now come from a file (`events-27dec.json`), so a newer copy of the live site doesn't upset them.

**Batch 19, 29 December 2026.** The clean-up, and every page once more. The old colours, two photos and a few unused names are out; nothing that was drawn changed (279 pictures compared). The admin opens the next page with a full load after a save. Then every check of all the batches ran again on this version, in Chrome's engine, and the pages in Safari's at iPhone and iPad size: all pass. New: `every-page.cjs` opens every page as each kind of visitor and follows each of their links; all lead somewhere, every picture shows, and no page is too wide from 320 to 1920 px. All 884 tests pass. Compared with the live version, no file in the locked places changed in the whole branch.

**Batch 18, 29 December 2026.** Discount codes, Affiliates, Franchises, Event Types, SEO, Member Feedback and Reports, in every state, for Gil and, where they may see them, for a franchisee. What's asked for and saved is exactly what it was, and the reports' figures and printed words are the same (the same done on the old site and the new, compared by script). In the private database a code, a promotion, a franchisee, an event type and SEO wording were made, changed and deleted, and put back. The blast editor's text size is corrected; what the blast forms save is otherwise the same as on the old site. All 884 tests pass. No other page changed. No change in the locked places.

**Batch 17, 29 December 2026.** Social Ads and the Ad Maker, in every state, for Gil and for a franchisee. The files it downloads were compared with the design's finished pictures by script, in all four sizes and both templates, in Chrome's and Safari's engines. Also tried: every line empty, very long texts, styled words, tall and wide photos, and the slider at both ends. What the editors save is exactly what they saved before (the same done on the old site and the new, compared by script). Copies of Gil's six saved ads open in both templates, and saving one without a change saves what it was. In the private database an ad was made, saved, opened, duplicated, given a photo and deleted. All 884 tests pass. No other page changed. No change in the locked places.

**Batch 16, 29 December 2026.** The Members list, a member's page, Add member and Venues with its form, in every state, for Gil and for a franchisee. What's asked for and saved is exactly what it was (the same done on the old site and the new, compared by script). In the private database a member was added, found, edited and deleted, and a venue created, copied, renamed and deleted; all of it was put back. All 884 tests pass. No other page changed. No change in the locked places.

**Batch 15, 29 December 2026.** The blasts: the list, Create, Edit, a blast's Preview, Send, History and Clicks, and "Blast filtered members", in every state. What's saved and sent for is exactly what it was, the text editor's formatting included (the same done on the old site and the new, compared by script). Nothing was sent to anyone: sending, pausing and cancelling were checked with made-up answers. In the private database a blast was made, edited, retired, used again, counted, duplicated and set for filtered members, then removed. All 884 tests pass. Of the other pages only Reports changed: its two tabs are a little narrower on a phone. No change in the locked places.

**Batch 14, 29 December 2026.** The bookings of an event, Add a new booking, Add a new member, the check-in QR code, and Matches and choices, in every state, on a table and on cards, for Gil and for a franchisee. What's saved is exactly what was saved before (the same done on the old site and the new, compared by script). In the private database someone was checked in, edited, refunded and booked in again, and a new member was added; all of it was put back. The QR code was read back from the picture square by square: it holds the check-in address. All 884 tests pass. Of the other pages only `/admin/members/new` changed: it shares the new member's boxes. No change in the locked places.

**Batch 13, 29 December 2026.** The admin's events list, Manage Event, New event, Edit event and a series, in every state, for Gil and for a franchisee. Both forms send exactly what they sent before (the same typed on the old site and the new, compared by script). In the private database an event was made, edited, copied, booked, closed early and refused a cancellation, and a weekly series was hidden, partly deleted and partly cancelled. All 884 tests pass. Of the other admin pages only SEO changed a little: its boxes' help is larger. No change in the locked places.

**Batch 12, 29 December 2026.** The admin's Dashboard, for Gil and for a franchisee, with "Coming up" in every state, and the messages for people who may not see a page. The database query is the same; it only passes on the date for the tile. Every link was followed, for both. All 884 tests pass. The Meta Pixel stays silent there. Every other visitor and member page looks the same as after batch 11 (compared by script). No change in the locked places.

**Batch 11, 29 December 2026.** The booked page and check-in, in every state, and the last details of the booking panel. Every word of the old pages is still there (compared by script), except the names of two buttons. In the private database a made-up member checked in, chose, sent, changed their mind and sent again, and met midnight and results worked out early: saved as before. No payment was tested, and nothing in the payment, booking or check-in code on the server changed. The Meta Pixel says the same after a booking as the old site, word for word, and stays silent on check-in. All 884 tests pass. No change in the locked places.

**Batch 10, 29 December 2026.** My Account, Edit profile, Change password, Event news and offers, and Finish setting up your account, in every state, for members and staff. A made-up member changed everything for real in the private database, and it was saved as before. All 884 tests pass. The Meta Pixel stays silent on all of them. No change in the locked places.

**Batch 9, 29 December 2026.** Feedback and Tell A Friend, in every state. The forms send what they sent before; a real message and a real invitation went through in the private database. All 884 tests pass. The Meta Pixel stays silent on both. No change in the locked places.

**Batch 8, 29 December 2026.** Upcoming Events for members, and My Match History, in every state: check-in, sold out, other cities, nothing on, no connection, matches of every kind. Everything the site's API gives a member is on the page (compared by script). All 884 tests pass. The Meta Pixel says the same as before. No change in the locked places.

**Event cards, 29 December 2026** (their own commit, before batch 8, with the user's yes). Ordinary links on every event card, the homepage's ticket and its bottom bar, and Back to the same place in the list. Checked in both browser engines. One run of `events-use.cjs D` stopped without a reason we could find; it didn't happen again in eight runs.

**Batch 7b, 29 December 2026.** How speed dating works, Over 40s & 50s and About, with their links in the menu, the footer, the homepage, Upcoming Events and every event's page. Compared with the content PDF by script, word for word. All 884 tests pass (5 new). The Meta Pixel now counts the three new pages, and says the same as before on the others. No change in the locked places.

**Two fixes, 29 December 2026** (their own commit, after batch 7). YouTube out of the Privacy Policy, and forms that keep early typing. Checked on eight forms in both browser engines with `node early-typing.cjs`; the old site sends blanks there.

**Batch 7, 29 December 2026.** Terms, Privacy, page not found and the error page. Before them, the messages without a connection on four pages. Every other word of Terms and Privacy is the same as on the live site (compared by script). All 879 tests pass. The Meta Pixel says the same as before. No change in the locked places.

**Batch 6, 28 December 2026.** Forgot, reset and set password, email confirmation, finishing sign-up, the mobile code, unsubscribe and opt out, in every state. The page after unsubscribing from My Account has the new look too. All 879 tests pass. The Meta Pixel stays silent on all of them. No change in the locked places.

**Batch 5, 28 December 2026.** Contact, Log In and Sign Up, in every state, and the fix for events' old addresses (its own commit, before the batch). All 879 tests pass. The Meta Pixel says the same as before. No change in the locked places.

**Batch 4, 28 December 2026.** An event's page, for visitors and members, in every state, with "What to expect", "More events near your age" and the bar at the bottom. The new Google wording for events whose SEO boxes are empty. All 879 tests pass (6 new). No change in the locked places.

**Gil's answers, 28 December 2026.** The couples' letters on the homepage, in place of the stand-in quotes. The old site's pages saved beside this project. The live site's current events tried in the new design: they fit, and his new photos are wide and have no words on them. All 873 tests pass. No change in the locked places.

**Batch 3, 28 December 2026.** Upcoming Events for visitors, with search, age, month and type filters. The two guest-quote cards on the homepage. A guard for pages that load late, on the whole site. A fix to batch 2's bar at the bottom of the homepage, which took two lines at 360 to 389 px and at 1024 px when the date had two digits. The admin pages that batch 2 hadn't pictured are the same as before. All 873 tests pass (13 new). No change in the locked places.

**Batch 2, 28 December 2026.** The homepage, with today's four photos, the kit's other photos, and events from the database. `/events` for visitors has the new cards already. The homepage's built-in SEO wording is new, but the saved one in admin still shows. All 860 tests pass (11 new). No change in the locked places.

**Batch 1, 28 December 2026.** Colours, fonts, logo, icons, shared pieces, header, phone menu and footer. Every page now uses them; page layouts and texts are still the old ones. The first pages with the new tables are Venues and Event Types. No change in the locked places. All 849 tests pass.
