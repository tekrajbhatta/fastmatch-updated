# Dynamic content

Text, pictures and SEO values the new design shows but doesn't own: they come from the database or an admin page. The redesign doesn't change any of them. This is the list to update afterwards, by script or in admin.

"PDF" is the item's number in `content-audit/fastmatch-updated-content.pdf`, which has the full new wording. "Now" is what the live data said on 27 December 2026. Gil has been editing events on the live site since, so the event rows were checked against the live pages again on 28 December. **Compare with the live value before changing anything**: a script must stop where the value isn't the one listed here.

**`src/scripts/launchTexts.ts` (batch 20) makes the changes to the SEO page, the event types, the two venues and the seven listed events.** The old and the new words, exactly as they are in the live copy of 29 December, are in `src/lib/launchTexts.ts`. Not by script: the saved ads, and Gil's four events that aren't listed (47, 50, 51, 53).

## Homepage

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/` | Google title | `PageSeo.metaTitle`, key `home` (SEO) | FastMatch \| Speed Dating Sydney & Australia's Original Singles Events | Speed Dating Sydney \| Singles Events by Age \| FastMatch (PDF 1). Emptying the box does the same: the code now has this wording. | |
| `/` | Google description | `PageSeo.metaDescription`, key `home` (SEO) | Meet real people face to face with FastMatch, Australia's original speed dating pioneer since 1999. Book fun Sydney speed dating & singles events today. | Speed dating in Sydney for singles, grouped by age. Meet face to face at a real venue, not on an app. Established 1999. See dates and book online. (PDF 2). Emptying the box does the same. | |
| `/` | Keywords | `PageSeo.keywords`, key `home` (SEO) | Ten phrases, some naming Melbourne, Brisbane, Adelaide and Perth | Empty (PDF 3). The page then has no keywords tag. | |
| `/` | Lime bar at the top | Made from the next events whose type isn't "Speed dating", four dates at most | FREE SPEED DATING in Sydney · 27 January, 2 & 3 February | Nothing to type. It follows the event type's name, and disappears after the last date. | |
| `/` | "Where we meet in Sydney": the venues' pictures | `Venue.imageUrl`, or `Venue.logoUrl` when it's empty (Venues), of The Nocturne and The Nag's Head in Sydney, found by name | The Nocturne: its round sign, 1040 × 1387, and no logo. The Nag's Head: the front of the pub, 480 × 640, and a photo of its hanging sign as the logo. | Fine as they are. A larger photo of The Nag's Head would be sharper on phones. A new picture shows by itself, cut where today's is: if a sign is cut off, change `focus` in `VENUES` (`src/app/page.tsx`). | 2:1 on phones and tablets, square or a little taller on computers. Best 1040 wide or more, with the sign in the middle. |

## Upcoming Events

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/events` | Google title | `PageSeo.metaTitle`, key `events` (SEO) | Upcoming Speed Dating & Singles Events in Sydney \| FastMatch | Fine as it is (PDF 57) | |
| `/events` | Google description | `PageSeo.metaDescription`, key `events` (SEO) | Browse upcoming FastMatch speed dating and singles events in Sydney and across Australia. Find your age group, book online, and meet singles face to face. | See every upcoming FastMatch speed dating and singles event in Sydney, with the date, age group, venue and price. Find your age group and book online. (PDF 58). Emptying the box does the same: the code now has this wording. | |
| `/events` | Keywords | `PageSeo.keywords`, key `events` (SEO) | Six phrases, the last naming Melbourne, Brisbane, Adelaide and Perth | Empty (PDF 59). The page then has no keywords tag. | |
| `/events` | The filter buttons for month and event type | Made from the events listed: `Event.startsAt`, `EventTheme.name` | January, February, March. FREE SPEED DATING, Speed dating. | Nothing to type. The types follow the names in the next table. A City filter appears once there are events in two cities, and the heading then stops naming Sydney. | |

## Event cards: homepage, Upcoming Events

The next-event ticket and the bar at the bottom of the homepage use the same fields. They show the first paid event that can still be booked, and a free one only when there's no other (the user, 1 January 2027).

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/`, `/events` | Event type | `EventTheme.name` (Event Types) | FREE SPEED DATING (events 41, 37, 46) | Free speed dating, like "Speed dating" beside it. Changing the letters alone doesn't change the events' addresses. | |
| `/`, `/events` | Event type | `EventTheme.name` (Event Types) | Valentines Day Speed Dating (no listed event uses it now) | Valentine's Day Speed Dating (PDF 120) | |
| `/`, `/events` | Event type | `EventTheme.name` (Event Types) | Post Valentines Day Speed Dating (no event uses it) | Post-Valentine's Speed Dating (PDF 121) | |
| `/`, `/events` | Ages, date, time, price | `Event.ageMin`, `ageMax`, `startsAt`, `cost` (Events) | "Ages 45 to 60", "Tue 2 Feb · 7 pm", "$49" | Fine as they are, but the three free events cost $0 from the go-live on: they say "Free" (the user, 29 December). | |
| `/`, `/events` | The event's own name | `Event.name` (Events) | "45 to 60 years" and so on | Fine. A name shows on the card only when it says more than the ages, such as "All age mingle". | |
| `/`, `/events` | What the price includes | `Event.offering` (Events) | "inc one drink" on the four paid events (42, 40, 52, 54), nothing on the three FREE ones | Fine as they are | |
| `/`, `/events` | Venue name | `Venue.name` (Venues) | The Nags Head | The Nag's Head (PDF 117) | |
| `/`, `/events` | Venue address, and the suburb on the photo | `Venue.address` (Venues) | 162 Johns St Glebe | 162 St Johns Rd, Glebe (PDF 118). The street name is wrong today. | |
| `/`, `/events` | Venue address, and the suburb on the photo | `Venue.address` (Venues) | 557 Crown St Surry Hills | 557 Crown St, Surry Hills (PDF 115) | |
| `/`, `/events` | Description: its first two lines | `Event.description`, or `Venue.description` when empty (Events) | Gil rewrote 41, 37, 46 and 42. 52 and 54 have the same text. | Written again from the PDF's texts (105 to 114) for the dates, ages and types of 29 December: in `src/lib/launchTexts.ts`. | |
| `/`, `/events` | Photos of the seven listed events | `Event.photoUrl`, or `Venue.imageUrl` when empty (Events) | New from Gil: wide, no words, 1040 × 690 | Fine as they are | 16:10, best at 1120 × 700 or more |

The suburb is what follows the last comma of the address. The two addresses have no comma, so the photos say "Sydney" until they're corrected.

## An event's page

It uses the event card's fields above, and these:

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/events/…` | Google title | `Event.metaTitle` (Events, "SEO") | Filled in on 13 December with the older wording, such as "Speed Dating 45 to 60 Years in Sydney \| FastMatch". Some no longer match the event. | Empty the box, and the code's wording shows and always follows the event: "Speed Dating Sydney, Ages 45–60, Tue 2 Feb \| FastMatch" (PDF 76) | |
| `/events/…` | Google description | `Event.metaDescription` (Events, "SEO") | The older wording. Two have the wrong weekday: event 41 says "Tuesday 27th January" (a Wednesday), event 37 "Wednesday 2nd February" (a Tuesday). | Empty the box (PDF 77). The new wording has the date, time, venue and price. | |
| `/events/…` | Keywords | `Event.keywords` (Events, "SEO") | Filled in on 13 December | Empty. The page then has no keywords tag. | |
| `/events/…` | Description, in full | `Event.description`, or `Venue.description` when empty (Events) | As on the cards. The first paragraph is shown larger, and an empty line starts a new one. | See the cards. Leave out group sizes. | |
| `/events/…` | The large photo | `Event.photoUrl`, or `Venue.imageUrl` when empty (Events) | Gil's new photos | Fine as they are. Without a photo the page has none; a photo that fails to load leaves a plum panel. | 16:10 on phones, a little taller on computers. Best at 1600 × 1000, with nothing important at the edges. |
| `/events/…` | Venue logo, beside its name and address | `Venue.logoUrl` (Venues) | The Nags Head has one, The Nocturne doesn't (a small icon shows) | Fine as they are | Square is best, 200 × 200 or more |

## Members: Upcoming Events, My Match History

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/events`, `/matches` | The cards, rows and tickets of events | The same fields as the event cards above. The tickets and rows show the venue's address too. | As above | The addresses need their comma (PDF 115, 118): without it a row says "Sydney" in place of the suburb | As above |
| `/matches` | The title of a past event | `Event.name`, with `EventTheme.name` under it | "45 to 60 years", "30-45 years" | Fine as they are | |
| `/matches` | The offer for someone who hasn't been to an event | `DiscountCode`, code `FMDC10` (Discount codes): shows only while it's current | "$10 OFF" | Fine as it is | |

## Members: My Account

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/account` | "Your next event" | The member's first coming booking, with the same fields as the ticket on Upcoming Events | | The addresses need their comma (PDF 115, 118) | |
| `/account/edit-profile` | The list of cities | `City.name` | 18 cities | Fine as they are | |

## Members: booking and check-in

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/events/…/checkin` | The event's name: over the title, on the number ticket, and when choosing is over | `EventTheme.name` and `Event.name`, as in the emails | "Speed dating, 29 to 45 years" | Nothing to type. "FREE SPEED DATING" shows in capitals on the ticket: see the event types above. | |
| `/events/…/checkin` | Their number, and the names to choose from | `Booking.badge`, `Member.name` (first name and one letter) | "07", "Olivia B." | Nothing to type | |

The booked page shows nothing from the database but the number of friends booked in.

## Members: Feedback

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/feedback` | The choices under "My feedback is about the event" | The member's bookings: `Event.startsAt`, `Event.name`, `Venue.name` | "Wed, 9 Dec 2026: 45 to 60 years at The Nocturne" | Nothing to type | |

Tell A Friend shows nothing from the database.

## Over 20s, 30s, 40s, 50s and 60s

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/speed-dating-over-20s-sydney` to `/speed-dating-over-60s-sydney` | The event cards | The listed events in Sydney that suit the age: `Event.ageMin` to `Event.ageMax` takes at least half of the ten years, or starts at one of them (`onAgePage` in `src/lib/agePages.ts`). The cards show the same fields as on Upcoming Events. | On 1 January 2027, of the live site's seven events: over 20s one (52, ages 27 to 42), 30s three, 40s four, 50s four, 60s two | Nothing to type. With none, the page says so and offers event news. An event for the early 20s, and one that goes past 65, would fill the two thin pages. | |

How speed dating works and About show nothing from the database.

## Contact, Sign Up

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/contact` | Google title | `PageSeo.metaTitle`, key `contact` (SEO) | Contact FastMatch \| Speed Dating & Singles Events Australia | Contact FastMatch \| Sydney Speed Dating Enquiries (PDF 191). Emptying the box does the same: the code now has this wording. | |
| `/contact` | Google description | `PageSeo.metaDescription`, key `contact` (SEO) | Have a question about our Sydney speed dating events, bookings, or franchises across Australia? Get in touch with the FastMatch team. | Questions about a speed dating event in Sydney, your booking or your matches? Send the FastMatch team a message and we'll get back to you by email. (PDF 192). Emptying the box does the same. | |
| `/contact` | Keywords | `PageSeo.keywords`, key `contact` (SEO) | Four phrases | Empty. The page then has no keywords tag. | |
| `/register` | The list of cities | `City.name` | 18 cities, from Adelaide to Wollongong | Fine as they are | |

## Terms, Privacy

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/terms` | Google title and description | `PageSeo.metaTitle`, `PageSeo.metaDescription`, key `terms` (SEO) | The same as the built-in wording | Fine as they are (PDF 232) | |
| `/terms` | Keywords | `PageSeo.keywords`, key `terms` (SEO) | Fastmatch terms and conditions, Fastmatch booking policy | Empty. The page then has no keywords tag. | |
| `/privacy` | Google title and description | `PageSeo.metaTitle`, `PageSeo.metaDescription`, key `privacy` (SEO) | The same as the built-in wording | Fine as they are (PDF 232) | |
| `/privacy` | Keywords | `PageSeo.keywords`, key `privacy` (SEO) | Fastmatch privacy policy, Fastmatch Australia | Empty. The page then has no keywords tag. | |

## Admin

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/admin/events`, `/admin/events/[event]` and its forms | The events themselves, their venue's photo and description | `Event`, `Venue`, `EventTheme`, `City` | As typed by Gil | See "Event cards" above. The three SEO boxes on Edit event: empty them, and the code's wording shows in grey. | |
| `/admin` | "Coming up": the events of the next two days | `Event.number`, `Event.name`, `EventTheme.name`, `Event.startsAt`, `Venue.name`, `City.name`, and the bookings counted | "Speed dating, 28 to 48 years" | Nothing to type | |
| `/admin/events/[event]/bookings`, `/bookings/new`, `/members/new` | Who's booked, how they paid, and the event's name, venue, price and places | `Booking`, `Member`, `Event`, `Venue`, `City` | As booked, or typed by staff | Nothing to type | |
| `/admin/events/[event]/checkin-qr` | The event's name on the poster | `Event.name` | "28 to 48 years" | Nothing to type. The poster doesn't say what kind of event it is, as before. | |
| `/admin/events/[event]/matches` | What members chose, and their matches | `Rating`, `Match`, `Member`, `EventTheme` | As members chose | Nothing to type | |
| `/admin/blasts`, `/admin/blasts/[blast]`, `/admin/members/blast` | The blasts, their words, photos and links | `Campaign`, `CampaignTemplate` | As written by Gil | Nothing to change in what was sent. New ones: "FastMatch", and no "original" or "pioneers" (the content PDF's rules). | Photo: 660 wide is enough |
| `/admin/blasts/[blast]` | History and Clicks | `CampaignSend`, `BlastLink`, `BlastClick` | As sent and clicked | Nothing to type | |
| `/admin/members`, `/admin/members/[member]` | The members and what they did | `Member`, `Booking`, `EventView`, `BlastClick`, `Match` | As they signed up | Nothing to type | |
| `/admin/venues` | A venue's logo and image, its address and description | `Venue.logoUrl`, `Venue.imageUrl`, `Venue.address`, `Venue.description` (Venues) | Some have no logo or image | A logo or image for each: until then the list shows a small shop icon. Addresses with a comma before the suburb (PDF 115, 118). | Logo 320 × 320, image 1120 × 700 |
| `/admin/social-ads`, `/admin/ad-maker` | The saved ads: name, words, colours, photo | `SocialAd.name`, `SocialAd.design` | Six, by Gil. Badge: "Australia's original speed dating pioneers are back!!" | Badge: "Established 1999" (PDF 226). "Fastmatch" in their words: "FastMatch". | Photo: 1080 wide or more |
| `/admin/social-ads` | Each ad's small picture | `SocialAd.picture` | In the old design | Open each ad and press Save: it's drawn again | Made by the Ad Maker, 560 × 280 |
| `/admin/discounts`, `/admin/affiliates` | The codes, what they're for, and the affiliates | `DiscountCode`, `Affiliate` | As typed by Gil or a franchisee | Nothing to change for the design | |
| `/admin/franchises` | The franchisees, their locations and dates | `Member` (`isFranchisee`), `City` | As typed by Gil | Nothing to type | |
| `/admin/event-types` | The event types' names, on every event's page and card | `EventTheme.name` | As typed by Gil | Nothing to change for the design | |
| `/admin/seo` | Google's wording for five public pages | `PageSeo` | See the rows of those pages above | See the rows of those pages above | |
| `/admin/feedback` | What members wrote | `Feedback` | As written | Nothing to type | |
| `/admin/reports` | Every figure | `Event`, `Booking`, `Member`, `Match`, `DiscountCode` | Counted | Nothing to type | |

## Typed in the code, to keep in step

These name facts that otherwise come from admin. Change them in the code when the facts change.

- Homepage (`src/app/page.tsx`), "Where we meet in Sydney": the two venues, with the correct name and address already, and the address in their links to Google Maps. Their pictures are found in admin by these names (capitals and apostrophes don't matter): when a venue is renamed there, change `VENUES` too, or it shows an icon.
- The shared answers (`src/components/site/answers.tsx`: How speed dating works, the homepage, Contact, the age pages): "Most events are $49, including GST", the refund rules, which must agree with the Terms, and bringing friends ($10 off each, up to five women and five men).
- Upcoming Events (`src/app/events/VisitorEvents.tsx`), "Which event should I choose?": The Nocturne in Surry Hills and The Nag's Head in Glebe.
- An event's page (`src/components/site/EventDetails.tsx`), "What to expect": five minutes each, arriving 10 minutes early, and the refund rules, which must agree with the Terms.
- How speed dating works (`src/app/how-speed-dating-works/page.tsx`): the reminder a day or two before, check-in from an hour before, choices until midnight, matches kept for 6 months.
- About (`src/app/about/page.tsx`): the story, how the events are run, and Gil's name, photo (`public/photos/gil-avenaim.jpg`, 344 × 386: a larger one can be shown larger) and words.
- The Google wording of these two pages and of the five age pages: at the top of each page's file.
- Homepage (`src/app/page.tsx`), "Couples who met at FastMatch": three real letters from the old site. Keep the words exactly as they are.
- Ad Maker (`src/app/admin/ad-maker/ad-maker.html`, `PRESETS`): the four starting texts, with their offers and the codes FMOLD50, FMNEW25 and FMDC25. None of those three codes was in admin, Discount codes, in the copy of the live database of 27 December: they have to be made before such an ad goes out.
