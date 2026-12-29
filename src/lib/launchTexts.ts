/**
 * The words for the redesign's go-live (30 Dec 2026) that aren't in the code
 * but in the database: Google's wording, the two venues, the event types'
 * names and the seven listed events' descriptions. And the three free events
 * cost $0 from now on: they were $49, and free with a code. Written into the
 * live database once, by src/scripts/launchTexts.ts.
 *
 * `from` is what each box said in the copy of the live database of
 * 29 December 2026. The script stops where a box says anything else, and can
 * put `from` back. An empty (null) Google box shows the wording the site
 * writes itself (src/lib/seo.ts), which follows every later edit.
 *
 * The descriptions follow the content plan (items 105 to 122): each has its
 * own beginning, because the first two lines show on the event's card, and
 * none repeats the date, the price or the exact ages, which the page shows
 * itself. Straight apostrophes in the names: a curly one makes text messages
 * cost more.
 */

export interface TextChange {
  table: 'pageSeo' | 'eventTheme' | 'venue' | 'event';
  /** The page's key, the event's number, or the row's id. */
  key: string | number;
  field: string;
  from: string | number | boolean | null;
  to: string | number | boolean | null;
  /** What the preview calls it. */
  label: string;
}

/** What an event's new description relies on. If one of these has changed, its text may be wrong. */
export interface EventFacts { startsAt: string; ageMin: number; ageMax: number; cost: number; offering: string; themeId: string; venueId: string }

const NOCTURNE = 'cmwan2xja00011rgb7ohkp9q8';
const NAGS_HEAD = 'cmwe73hyg0001w40rmx87r1bv';
const SPEED_DATING = 'cmsu8t5sd0009idk8ce92o83o';
const FREE_SPEED_DATING = 'cmy6ikdv3000hbafyth136xdl';

/** Google's title, description and keywords, saved on 13 December. All of them are emptied. */
const PAGES: Record<string, [title: string, description: string, keywords: string]> = {
  home: [
    "FastMatch | Speed Dating Sydney & Australia's Original Singles Events",
    "Meet real people face to face with FastMatch, Australia's original speed dating pioneer since 1999. Book fun Sydney speed dating & singles events today.",
    "Fastmatch, Fastmatch dating, Fastmatch Australia, speed dating Sydney, singles events Sydney, speed dating Australia, speed dating Melbourne, speed dating Brisbane, speed dating Adelaide, speed dating Perth",
  ],
  events: [
    "Upcoming Speed Dating & Singles Events in Sydney | FastMatch",
    "Browse upcoming FastMatch speed dating and singles events in Sydney and across Australia. Find your age group, book online, and meet singles face to face.",
    "upcoming speed dating Sydney, singles events in Sydney, Fastmatch events, Sydney speed dating near me, singles nights Sydney, singles events Melbourne, Brisbane, Adelaide, Perth",
  ],
  contact: [
    "Contact FastMatch | Speed Dating & Singles Events Australia",
    "Have a question about our Sydney speed dating events, bookings, or franchises across Australia? Get in touch with the FastMatch team.",
    "contact Fastmatch, Fastmatch Sydney, Fastmatch Australia, speed dating enquiries",
  ],
  terms: [
    "Terms & Conditions | FastMatch Australia",
    "Review FastMatch's terms and conditions for speed dating and singles event bookings, cancellations, refunds, and match privacy.",
    "Fastmatch terms and conditions, Fastmatch booking policy",
  ],
  privacy: [
    "Privacy Policy | FastMatch Australia",
    "Read how FastMatch collects, uses, and protects your personal information and match details under the Australian Privacy Principles.",
    "Fastmatch privacy policy, Fastmatch Australia",
  ],
};

const TYPES: { id: string; from: string; to: string }[] = [
  { id: FREE_SPEED_DATING, from: "FREE SPEED DATING", to: "Free speed dating" },
  { id: 'cmy6ignst000gbafy9g1bj7wv', from: "FREE VALENTINES DAY SPEED DATING", to: "Free Valentine's Day Speed Dating" },
  { id: 'cmwwryxfz0000cw0jj8e4fysu', from: "Valentines Day Speed Dating", to: "Valentine's Day Speed Dating" },
  { id: 'cmxp52pzt0008zsw6ezuyz7l4', from: "Pre Valentines Day Speed Dating", to: "Pre-Valentine's Speed Dating" },
  { id: 'cmxp540vk0009zsw643vqwbsu', from: "Post Valentines Day Speed Dating", to: "Post-Valentine's Speed Dating" },
];

/** The site takes the suburb from what follows the comma. The Nag's Head is on St Johns Rd: "Johns St" was a mistake. */
const VENUES: { id: string; from: { name: string; address: string; description: string }; to: { name: string; address: string; description: string } }[] = [
  {
    id: NOCTURNE,
    from: {
      name: "The Nocturne",
      address: "557 Crown St Surry Hills",
      description: "A great intimate bar right in the heart of Surry Hills. We have the upstairs area all to ourselves so that makes this the perfect speed dating venue. \n\nGreat cocktails, vibe and surrounded by some of Surry Hills’ best eateries. Join us for another great Fastmatch speed dating event and get ready to meet some of Sydney’s most outgoing singles.",
    },
    to: {
      name: "The Nocturne",
      address: "557 Crown St, Surry Hills",
      description: "The Nocturne is a small cocktail bar on Crown Street, in the heart of Surry Hills. We have the upstairs area to ourselves, and there are plenty of places to eat nearby.",
    },
  },
  {
    id: NAGS_HEAD,
    from: {
      name: "The Nags Head",
      address: "162 Johns St Glebe",
      description: "A traditional gastropub which combines the charm of a classic pub with the creativity of modern gastronomy. Great atmosphere, intimate, with a terrific range of cocktails, beers and refined wines...just perfect for our Fastmatch speed dating events.",
    },
    to: {
      name: "The Nag's Head",
      address: "162 St Johns Rd, Glebe",
      description: "The Nag's Head is a classic Glebe pub with a gastropub menu and a good range of cocktails, beers and wines.",
    },
  },
];

const CELEBRATING = "We're back, and we're celebrating with a few free events. Book your place and there's nothing to pay.";

/**
 * `seo`: the title, description and keywords saved on 13 December, some about an
 * earlier date. Emptied, as on the pages. `free`: its price becomes $0, and the
 * discount code box goes, as there's nothing to take a discount off.
 */
export const EVENTS: { number: number; free?: true; facts: EventFacts; seo?: [string, string, string]; from: string; to: string[] }[] = [
  { // Wed 27 January
    number: 41, free: true,
    facts: { startsAt: '2027-01-27T08:00:00.000Z', ageMin: 50, ageMax: 65, cost: 49, offering: 'NONE', themeId: FREE_SPEED_DATING, venueId: NOCTURNE },
    seo: [
      "FREE SPEED DATING 50 to 65 Years in Sydney | FastMatch",
      "Join FastMatch for Speed Dating in Sydney at The Nocturne on Tuesday 27th January 2027. Meet local singles aged 50 to 65 face to face. Book your spot online today.",
      "speed dating Sydney, singles events in Sydney, 50 to 65 speed dating Sydney, Fastmatch Sydney, Fastmatch dating",
    ],
    from: "We're back by popular demand, and ready to host our famous speed dating events again - the Fastmatch way!. Join us to celebrate our return with a few FREE relaunch events. \n\nMeet, banter, drink and laugh your way through 10 energetic singles in a series of fun 5 minutes dates…and when the speed dating is over you can mingle by the bar and keep the night going. \n\nHurry reserve your FREE place now! The Nocturne is an intimate venue with a maximum capacity of 24 persons! USE CODE FMFEBFREE ",
    to: [
      "We're back, and we'd love you to join us for an easy evening out in Surry Hills: five minutes with one person, then on to the next. It's for singles from 50 to their mid-60s.",
      "We have the upstairs area of The Nocturne, a small cocktail bar on Crown Street, to ourselves. When the last round is over, stay for a drink and keep talking.",
      "We're celebrating with a few free events, and this is one of them. Book your place and there's nothing to pay.",
    ],
  },
  { // Tue 2 February
    number: 37, free: true,
    facts: { startsAt: '2027-02-02T08:00:00.000Z', ageMin: 45, ageMax: 60, cost: 49, offering: 'NONE', themeId: FREE_SPEED_DATING, venueId: NAGS_HEAD },
    seo: [
      "FREE SPEED DATING 45 to 60 Years in Sydney | FastMatch",
      "Join FastMatch for Speed Dating in Sydney at The Nags Head on Wednesday 2nd February 2027. Meet local singles aged 45 to 60 face to face. Book your spot online today.",
      "speed dating Sydney, singles events in Sydney, 45 to 60 speed dating Sydney, Fastmatch Sydney, Fastmatch dating",
    ],
    from: "We're back and celebrating with a few FREE relaunch events in February!.\n\nThe Nags Head combines the charm of a classic pub with the creativity of modern gastronomy. Great atmosphere, intimate, with a terrific vibe and a super range of cocktails, beers and refined wines...just perfect for our Fastmatch speed dating events.\n\nHurry and reserve your FREE place now! USE CODE FMFEBFREE Maximum 24 persons.",
    to: [
      "If the apps have started to feel like a second job, try a relaxed evening in Glebe instead, with singles from their mid-40s to 60.",
      "It's simple: sit down, talk for five minutes and decide for yourself. The Nag's Head is a classic pub with a good range of cocktails, beers and wines, so stay on afterwards if you'd like a longer chat.",
      CELEBRATING,
    ],
  },
  { // Wed 3 February
    number: 46, free: true,
    facts: { startsAt: '2027-02-03T08:00:00.000Z', ageMin: 30, ageMax: 45, cost: 49, offering: 'NONE', themeId: FREE_SPEED_DATING, venueId: NOCTURNE },
    seo: [
      "FREE SPEED DATING 30 to 45 Years in Sydney | FastMatch",
      "Join FastMatch for SPEED DATING in Sydney at The Nocturne on Wednesday 3 February 2027. Meet local singles aged 30 to 45 face to face. Book your spot online today.",
      "speed dating Sydney, singles events in Sydney, 30 to 45 speed dating Sydney, Fastmatch Sydney, Fastmatch dating",
    ],
    from: "We're back and ready to start hosting our classic speed dating events the Fastmatch way... and to celebrate we are offering some FREE places to our relaunch event.\n\nReserve your FREE place NOW!! USE CODE FMFEBFREE ",
    to: [
      "Swap the scrolling for a midweek evening out in Surry Hills, with singles from 30 to their mid-40s who would rather talk than text.",
      "We have the upstairs area of The Nocturne, a small cocktail bar on Crown Street, to ourselves. Meet someone you like, and there's still time to make a plan for the weekend.",
      CELEBRATING,
    ],
  },
  { // Wed 24 February
    number: 42,
    facts: { startsAt: '2027-02-24T08:00:00.000Z', ageMin: 40, ageMax: 60, cost: 49, offering: 'ONE_DRINK', themeId: SPEED_DATING, venueId: NAGS_HEAD },
    seo: [
      "SPEED DATING 40 to 60 Years in Sydney | FastMatch",
      "Join FastMatch for SPEED DATING in Sydney at The Nags Head on Wednesday 24 February 2027. Meet local singles aged 40 to 60 face to face. Book your spot online today.",
      "speed dating Sydney, singles events in Sydney, 40 to 60 speed dating Sydney, Fastmatch Sydney, Fastmatch dating",
    ],
    from: "It's not always about meeting singles in your own age group - sometimes it's just about meeting incredible people from all walks of life. This event could lead to romance but also for work opportunities, friendship, you might even meet a travel buddy.\n\nThe Nags Head combines the charm of a classic pub with the creativity of modern gastronomy along with a great atmosphere, an intimate vibe, and a super range of cocktails, beers and refined wines...just perfect for our Fastmatch speed dating events.\n\nHurry and reserve your place now! Maximum 24 persons. ",
    to: [
      "Sometimes the best conversation is with someone you wouldn't have searched for. This evening has a wider age range than most of our events, for people who care more about the person than the year they were born.",
      "It could lead to a date, a friend or even a travel buddy, so remember you can choose Friend as well as Date. It's at The Nag's Head in Glebe, a classic pub with a good range of cocktails, beers and wines.",
    ],
  },
  { // Tue 2 March
    number: 40,
    facts: { startsAt: '2027-03-02T08:00:00.000Z', ageMin: 50, ageMax: 65, cost: 49, offering: 'ONE_DRINK', themeId: SPEED_DATING, venueId: NAGS_HEAD },
    seo: [
      "Speed Dating 50 to 65 Years in Sydney | FastMatch",
      "Join FastMatch for Speed Dating in Sydney at The Nags Head on Tuesday 2 March 2027. Meet local singles aged 50 to 65 face to face. Book your spot online today.",
      "speed dating Sydney, singles events in Sydney, 50 to 65 speed dating Sydney, Fastmatch Sydney, Fastmatch dating",
    ],
    from: "A traditional gastropub which combines the charm of a classic pub with the creativity of modern gastronomy. Great atmosphere, intimate, with a terrific range of cocktails, beers and refined wines...just perfect for our Fastmatch speed dating events.",
    to: [
      "Meeting someone new in your 50s and 60s should feel easy. Here it's one table, one person and five minutes to see if the conversation flows, at a classic pub in Glebe.",
      "Come on your own or with a friend. The Nag's Head has a good range of cocktails, beers and wines, so stay on afterwards if you'd like a longer chat.",
    ],
  },
  { // Wed 3 March
    number: 52,
    facts: { startsAt: '2027-03-03T08:00:00.000Z', ageMin: 27, ageMax: 42, cost: 49, offering: 'ONE_DRINK', themeId: SPEED_DATING, venueId: NOCTURNE },
    from: "Meet, banter, drink and laugh your way through 10 energetic singles in a series of fun 5 minutes dates…and when the speed dating is over you can mingle by the bar and keep the night going. \n\nHurry reserve your place now! The Nocturne is an intimate venue with a maximum capacity of 24 persons!",
    to: [
      "Tired of chats that fizzle out before you've even met? Do it the other way round: meet first, message later. This is a midweek evening in Surry Hills for singles from their late 20s to early 40s.",
      "We have the upstairs area of The Nocturne, a small cocktail bar on Crown Street, to ourselves. Come on your own or with a friend, and mingle by the bar once the last round is over.",
    ],
  },
  { // Tue 9 March
    number: 54,
    facts: { startsAt: '2027-03-09T08:00:00.000Z', ageMin: 35, ageMax: 49, cost: 49, offering: 'ONE_DRINK', themeId: SPEED_DATING, venueId: NOCTURNE },
    from: "Meet, banter, drink and laugh your way through 10 energetic singles in a series of fun 5 minutes dates…and when the speed dating is over you can mingle by the bar and keep the night going. \n\nHurry reserve your place now! The Nocturne is an intimate venue with a maximum capacity of 24 persons!",
    to: [
      "Meet, banter and laugh your way through an evening of five-minute dates in Surry Hills. It's for singles from their mid-30s to late 40s, and you don't need a clever profile or a perfect photo to join in.",
      "We have the upstairs area of The Nocturne to ourselves. When the speed dating is over, you can mingle by the bar and keep the night going.",
    ],
  },
];

const SEO_BOXES = ['metaTitle', 'metaDescription', 'keywords'] as const;

/** Every change, one box at a time. Google's boxes first: they were written from the old names. */
export function textChanges(): TextChange[] {
  return [
    ...Object.entries(PAGES).flatMap(([key, saved]) => SEO_BOXES.map((field, i) => ({ table: 'pageSeo' as const, key, field, from: saved[i], to: null, label: `SEO page, ${key}` }))),
    ...EVENTS.flatMap((e) => (e.seo ?? []).map((from, i) => ({ table: 'event' as const, key: e.number, field: SEO_BOXES[i], from, to: null, label: `Event #${e.number}, SEO` }))),
    ...TYPES.map((t) => ({ table: 'eventTheme' as const, key: t.id, field: 'name', from: t.from, to: t.to, label: 'Event type' })),
    ...VENUES.flatMap((v) => (['name', 'address', 'description'] as const).filter((f) => v.from[f] !== v.to[f]).map((field) => ({ table: 'venue' as const, key: v.id, field, from: v.from[field], to: v.to[field], label: `Venue, ${v.to.name}` }))),
    ...EVENTS.flatMap((e) => [
      ...(e.free ? [
        { table: 'event' as const, key: e.number, field: 'cost', from: e.facts.cost, to: 0, label: `Event #${e.number}` },
        { table: 'event' as const, key: e.number, field: 'fastmatchDiscounts', from: true, to: false, label: `Event #${e.number}` },
      ] : []),
      { table: 'event' as const, key: e.number, field: 'description', from: e.from, to: e.to.join('\n\n'), label: `Event #${e.number}` },
    ]),
  ];
}
