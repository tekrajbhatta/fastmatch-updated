# FastMatch (fastmatch.com.au)

Next.js 15 App Router, React 19, Tailwind 3, Prisma 5 with MySQL, vitest. A push to `master` deploys the live site.

## Redesign

The site was rebuilt to match a finished design, live since 30 December 2026. Then its colours changed: red main buttons and a new logo, on the site, in the Ad Maker's pictures and in the emails, live since 31 December 2026. Only colours and the logo changed: every feature, text, photo, size and position stayed as it was. New work goes on a branch of its own; the user checks it and puts it live.

`colour-update-progress.md` has the checklist, the user's answers and every button by colour. `redesign-progress.md` has the redesign's decisions, the shared pieces and how to run the tests. Read both before starting a batch.

### Colours

- **Red** (`cta`: #D6293F with white text, hover #B81530, pressed #971227, on plum #DD2C42) is the main action button: one in each form, card, tab or pop-up. Red is also the heart that means a match (`match`): a white heart on a red circle, or a red one on blush (`blush`, #FBECEA). Nothing else is red, except "Real people. Real conversations. Real matches." under the homepage's title: no text, links, prices or badges.
- **Violet** (#5B1A99) stays for links, small labels, icons, initials, progress bars, tick boxes and radio buttons, chosen photos and the focus ring. The only solid violet button is Reset filters on Upcoming Events (`variant="helper"`). Sign Up in the header and the admin's violet ones are red again, as on the old site (the user, 1 January 2027), also where a card then has two, such as Send test email and Send test SMS. The play buttons are red too: the video's (`Video.tsx`) and the small one in "Watch how it works" (the user, 1 January 2027).
- **Outlined:** the second action, every table row's button, and a Cancel that only closes a form.
- **Rust** (`error`, #A33000): every error, and delete, remove, refund, cancelling an event or a booking. An outline on the page (`danger`), solid only as the last button of a pop-up (`dangerSolid`).
- **Lime** is for dates, ticks, "confirmed" and icon circles. **Plum** is flat. No glows, gradients or coloured shadows.
- Pages and pop-ups that aren't in the kit follow the same rules. For a new button, ask the five questions in part 6 of the kit's `docs/colour-update.md`.
- The emails (`EMAIL_PALETTE`) and the Ad Maker (`ad-maker.html`) have colours of their own.

### Headings

One size for each kind, from `tailwind.config.ts`, never typed by hand (the user, 1 January 2027): page title `text-h1`, section title `text-h2` (`SectionTitle`), title of a form, pop-up or message `text-panel`, step or form part `text-step`, card `text-card`, small heading in a list or card `text-title`. Admin: `text-h1-admin` and `text-h2-admin`. The homepage has its own title, section titles (`text-h2-home`) and plum band. Since 1 January 2027 they're smaller, in step with the homepage's `h1` (52 px on a desktop): `text-h2-home` 36, `text-h2` 32, `text-panel` 24, `text-step` 22, `text-card` 20, `text-title` 17. Only the ages on an event's card (`EventCard`) are typed by hand, at 26: the user's design of 2 January 2027, `fastmatch-redesign/final-design/event-card-a1`.

### Sources

Paths are from the folder above this one.

- Design kit: `fastmatch-redesign/final-design/fastmatch-handoff-v2/fastmatch-handoff`. Read `docs/colour-update.md` before each batch, and `docs/ad-maker.md` before the Ad Maker. Use it for colours and the logo only: its texts, photos, sections and sample data are older than the site. The first kit, `fastmatch-handoff`, has the old violet buttons.
- Logo and favicon: **the very old ones**, from the site before the redesign (Gil, 1 January 2027), not the kits'. `public/logo.png` and `public/brand/`; how they were made: `fastmatch-redesign/logo-final/very-old-logo`. No "fm" letters anywhere. That folder also has a clean drawing (SVG) of the logo, which the video uses.
- Website text: `content-audit/fastmatch-updated-content.pdf`. Its items are numbered.
- The lead and the five steps on How speed dating works: Gil's own text, `How speed dating works at Fastmatch.pdf` (31 December 2026). It wins over the content PDF there. Only the lead's last sentence is the user's (1 January 2027).
- The top of that page, and the video on it and on the homepage: the user's design in `fastmatch-redesign/final-design/homepage-and-how-it-works-updated`, for the look only. The video: `new-animated-video`, whose README says how to change it. The site's copies are in `public/video`. It's on our own server, so the Privacy Policy doesn't name YouTube.
- Six texts are Gil's, through the user (1 January 2027), and win over the PDFs: "Which event should I choose?" on Upcoming Events, "Choose your matches privately", "Haven't been on a first date in years?" and no question about divorce on Over 40s, "Can I come on my own?" (`answers.tsx`), and "Before you send us an enquiry" on Contact.
- The third choice is called **"Not interested"** everywhere, never "No" (Gil, 1 January 2027), also in the video and the emails. In the database and the code it's still `NO`.
- Photos: **only real ones from FastMatch's own events**, never stock or AI-made ones (Gil, 1 January 2027). The homepage's banner is the next paid event's own photo (`HeroPhoto.tsx`, `bannerEvent`); `hero-pairs-at-long-tables` is for when there's none. Before adding one, soften any name tag that can be read, and don't show a photo twice on a page. Beside Log In and Sign Up are two photos the user chose on 2 January 2027 (`LOGIN_PAGE_PHOTO`, `REGISTER_PAGE_PHOTO`). More real ones are in `uploads` and, beside this project, `old images`; some of Gil's uploads are stock photos.
- SEO: `seo-audit/FastMatch SEO Plan for Gil.pdf`.
- The pages for over 20s, 30s, 40s, 50s and 60s (`src/lib/agePages.ts`, `AgePage.tsx`): each is about its own age only, in words, photos and questions of its own. Google treats near copies of one page as spam, so never fill one in from another; a unit test checks it.
- The old website's pages, and what they do and don't prove: `old-site-content/what-we-can-use.md`. Read it before the About page. Nothing on the site may be a guess.

If they disagree: the site as it is decides text, photos, sections and layout. The kit decides colours. The content PDF decides new static text, headings and Google wording (it wins over the SEO PDF). The app's own data decides facts such as events, prices, names and numbers.

### Don't touch

- Business logic, server actions, API routes, queries, database, migrations, login, roles, booking, payments, discount codes, matching, check-in, email and SMS sending, scheduled jobs, redirects, URLs, environment variables.
- Form field names, ids, types, values, hidden fields, validation rules. Query parameters and test ids.
- The Meta Pixel and other tracking: same events, same places.
- The words of the emails and the SMS. The emails have the site's look since 30 December 2026, and its red main button and new logo since the colour update (the user asked for both): `src/lib/emails/layout.ts` has their colours, buttons and boxes. Emails sent before 30 December still ask for `public/logo.png`, so that file stays.
- Anything stored in the database or edited in admin, including the SEO page's values. List it in `dynamic-content.md` instead. The user updates it later with scripts.
- These places must show no change in Git: `src/app/api`, `src/app/r`, `src/lib/campaigns`, `src/lib/reports`, `src/lib/sms`, `src/scripts`, `src/middleware.ts`, `prisma`, `members-import`, `.github`, `.env*`, `next.config.mjs`, `package*.json`.

Use this codebase's own components and conventions. Ask before adding a package. If the design needs new logic or data, follow `docs/page-map.md`. If that doesn't cover it, leave it out and list it.

### Never publish

- Sample data from the design. Never make up a quote. The three couples' letters on the homepage are real, from the old site, and Gil said yes to them (28 Dec 2026): leave their words exactly as they are.
- Anything in the PDFs marked GIL FIRST or waiting for an answer. Leave it out and list it.
- Claims the PDFs say to avoid ("original", "pioneers", "since 1999"), even where the design has them.

New pages are allowed (the user, 28 Dec 2026). Never create a new event.

### Old styles

Delete old styles, components and images only when a search shows nothing uses them.

### Each batch

- One batch at a time. Stop afterwards and wait for the user.
- Look at every state of a page, also the ones that show only sometimes: errors, empty lists, logged in or out, already booked, sold out, pop-ups.
- Run lint, type check, tests and build. Open every page at 390, 768 and 1440 px, and use each form, filter, menu and button. The user doesn't want "before" pictures (31 December 2026): `same-place.cjs` in the test tools compares every element with the version before, and only colours may differ.
- Test on localhost with test data only. Never send a blast, email or SMS to real people, take a real payment, or close or cancel a real event. The local `fastmatch_dev` database holds real members, so don't test on it.
- Report: pictures, files changed, every changed line that isn't a colour, a style or the logo and why, what was left out, and questions for the user or Gil.
- One commit, on the work's own branch. Never push or deploy.
- New text, pictures or SEO values that come from the database get a row in `dynamic-content.md`.
