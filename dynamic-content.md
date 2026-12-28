# Dynamic content

Text, pictures and SEO values the new design shows but doesn't own: they come from the database or an admin page. The redesign doesn't change any of them. This is the list to update afterwards, by script or in admin.

"PDF" is the item's number in `content-audit/fastmatch-updated-content.pdf`, which has the full new wording. "Now" is what the live data said on 27 December 2026.

## Homepage

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/` | Google title | `PageSeo.metaTitle`, key `home` (SEO) | FastMatch \| Speed Dating Sydney & Australia's Original Singles Events | Speed Dating Sydney \| Singles Events by Age \| FastMatch (PDF 1). Emptying the box does the same: the code now has this wording. | |
| `/` | Google description | `PageSeo.metaDescription`, key `home` (SEO) | Meet real people face to face with FastMatch, Australia's original speed dating pioneer since 1999. Book fun Sydney speed dating & singles events today. | Speed dating in Sydney for singles, grouped by age. Meet face to face at a real venue, not on an app. Established 1999. See dates and book online. (PDF 2). Emptying the box does the same. | |
| `/` | Keywords | `PageSeo.keywords`, key `home` (SEO) | Ten phrases, some naming Melbourne, Brisbane, Adelaide and Perth | Empty (PDF 3). The page then has no keywords tag. | |
| `/` | Lime bar at the top | Made from the next events whose type isn't "Speed dating", four dates at most | Valentines Day Speed Dating in Sydney · 9, 10, 16 & 17 February | Nothing to type. With the event types below it reads "Valentine's Day Speed Dating in Sydney · 9 & 10 February". It disappears after the last date. | |

## Upcoming Events

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/events` | Google title | `PageSeo.metaTitle`, key `events` (SEO) | Upcoming Speed Dating & Singles Events in Sydney \| FastMatch | Fine as it is (PDF 57) | |
| `/events` | Google description | `PageSeo.metaDescription`, key `events` (SEO) | Browse upcoming FastMatch speed dating and singles events in Sydney and across Australia. Find your age group, book online, and meet singles face to face. | See every upcoming FastMatch speed dating and singles event in Sydney, with the date, age group, venue and price. Find your age group and book online. (PDF 58). Emptying the box does the same: the code now has this wording. | |
| `/events` | Keywords | `PageSeo.keywords`, key `events` (SEO) | Six phrases, the last naming Melbourne, Brisbane, Adelaide and Perth | Empty (PDF 59). The page then has no keywords tag. | |
| `/events` | The filter buttons for month and event type | Made from the events listed: `Event.startsAt`, `EventTheme.name` | February, March. Speed dating, Valentines Day Speed Dating. | Nothing to type. The types follow the names in the next table. A City filter appears once there are events in two cities, and the heading then stops naming Sydney. | |

## Event cards: homepage, Upcoming Events

The next-event ticket and the bar at the bottom of the homepage use the same fields.

| Page | What it is | Table and field (admin page) | Now | Suggested | Picture |
|---|---|---|---|---|---|
| `/`, `/events` | Event type | `EventTheme.name` (Event Types) | Valentines Day Speed Dating | Valentine's Day Speed Dating (PDF 120) | |
| `/`, `/events` | Event type | `EventTheme.name` (Event Types) | Post Valentines Day Speed Dating (no event uses it) | Post-Valentine's Speed Dating (PDF 121) | |
| `/`, `/events` | Type of events 47 and 51 (16 and 17 February) | `Event.themeId` (Events) | Valentines Day Speed Dating | Post-Valentine's Speed Dating (PDF 108, 110) | |
| `/`, `/events` | Ages, date, time, price | `Event.ageMin`, `ageMax`, `startsAt`, `cost` (Events) | "Ages 45 to 60", "Tue 9 Feb · 7 pm", "$49" | Fine as they are | |
| `/`, `/events` | The event's own name | `Event.name` (Events) | "45 to 60 years" and so on | Fine. A name shows on the card only when it says more than the ages, such as "All age mingle". | |
| `/`, `/events` | What the price includes | `Event.offering` (Events) | "inc one drink" on events 40 and 52 only | If the other six include a drink too, set it on them. Their cards show the price alone until then. | |
| `/`, `/events` | Venue name | `Venue.name` (Venues) | The Nags Head | The Nag's Head (PDF 117) | |
| `/`, `/events` | Venue address, and the suburb on the photo | `Venue.address` (Venues) | 162 Johns St Glebe | 162 St Johns Rd, Glebe (PDF 118). The street name is wrong today. | |
| `/`, `/events` | Venue address, and the suburb on the photo | `Venue.address` (Venues) | 557 Crown St Surry Hills | 557 Crown St, Surry Hills (PDF 115) | |
| `/`, `/events` | Description: its first two lines | `Event.description`, or `Venue.description` when empty (Events) | See the PDF | PDF 105 to 107, 109, 111 to 114, one for each event. Each starts differently, so the cards do too. | |
| `/`, `/events` | Photo of events 37, 46, 47, 51 | `Event.photoUrl`, or `Venue.imageUrl` when empty (Events) | A "Happy Valentine's Day" card, 360 × 360 | A photo without words: the date and the suburb sit on its lower edge and cover them. Small pictures also look soft. | 16:10, at least 1120 × 700 |
| `/`, `/events` | Photo of events 40 and 42 | `Event.photoUrl` (Events) | The Nags Head from the street, upright, 480 × 640 | A wide photo. Only the middle of an upright one shows. | 16:10, at least 1120 × 700 |
| `/`, `/events` | Photo of events 41 and 52 | `Event.photoUrl` (Events) | The Nocturne's sign, upright, 1040 × 1387 | A wide photo | 16:10, at least 1120 × 700 |

The suburb is what follows the last comma of the address. The two addresses have no comma, so the photos say "Sydney" until they're corrected.

## Typed in the code, to keep in step

These name facts that otherwise come from admin. Change them in the code when the facts change.

- Homepage (`src/app/page.tsx`), "Where we meet in Sydney": the two venues, with the correct name and address already.
- Homepage (`src/app/page.tsx`), "How much does it cost?" in Common questions: "Most events are $49, including GST".
- Upcoming Events (`src/app/events/VisitorEvents.tsx`), "Which event should I choose?": The Nocturne in Surry Hills and The Nag's Head in Glebe.

**Before going live:** the two guest quotes on the homepage (`QUOTES` in `src/app/page.tsx`) are the design's stand-in words, "Guest quote to come…". Put real guests' words there, with their OK, or take the two cards out.
