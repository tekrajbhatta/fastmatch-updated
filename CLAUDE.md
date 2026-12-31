# FastMatch (fastmatch.com.au)

Next.js 15 App Router, React 19, Tailwind 3, Prisma 5 with MySQL, vitest. A push to `master` deploys the live site.

## Redesign

The site is being rebuilt to match a finished design, in batches, on the branch `redesign`. Change only how it looks and its static text. Every feature must keep working exactly as it does today.

`redesign-progress.md` has the checklist, the decisions already made, what was left out, and how to run the tests. Read it before starting a batch.

### Sources

Paths are from the folder above this one.

- Design kit: `fastmatch-redesign/final-design/fastmatch-handoff`. Read `docs/design-system.md` and `docs/page-map.md` before each batch, and `docs/ad-maker.md` before the Ad Maker. `pages/` has the code of every screen, `screens/` the pictures, `assets/` the photos, icons and fonts.
- Logo and favicon: `fastmatch-redesign/logo-final/fastmatch-logo-kit-new/fastmatch-logo-kit` (the user, 31 December 2026: "match" is lime on white). Its `README.md` replaces "Logo and favicon" in the design kit's `docs/design-system.md`, and its files the ones in the design kit's `assets/`.
- Website text: `content-audit/fastmatch-updated-content.pdf`. Its items are numbered.
- The lead and the five steps on How speed dating works: Gil's own text, `How speed dating works at Fastmatch.pdf` (31 December 2026). It wins over the content PDF there.
- SEO: `seo-audit/FastMatch SEO Plan for Gil.pdf`.
- The old website's pages, and what they do and don't prove: `old-site-content/what-we-can-use.md`. Read it before the About page. Nothing on the site may be a guess.

If they disagree: the kit decides looks and button names. The content PDF decides static text, headings and Google wording (it wins over the SEO PDF). The app's own data decides facts such as events, prices, names and numbers.

### Don't touch

- Business logic, server actions, API routes, queries, database, migrations, login, roles, booking, payments, discount codes, matching, check-in, email and SMS sending, scheduled jobs, redirects, URLs, environment variables.
- Form field names, ids, types, values, hidden fields, validation rules. Query parameters and test ids.
- The Meta Pixel and other tracking: same events, same places.
- The words of the emails and the SMS. The emails have the site's look since 30 December 2026 (the user asked): `src/lib/emails/layout.ts` has their colours, buttons and boxes. Emails sent before that day still ask for `public/logo.png`, so that file stays.
- Anything stored in the database or edited in admin, including the SEO page's values. List it in `dynamic-content.md` instead. The user updates it later with scripts.
- These places must show no change in Git: `src/app/api`, `src/app/r`, `src/lib/campaigns`, `src/lib/reports`, `src/lib/sms`, `src/scripts`, `src/middleware.ts`, `prisma`, `members-import`, `.github`, `.env*`, `next.config.mjs`, `package*.json`.

Use this codebase's own components and conventions. Ask before adding a package. If the design needs new logic or data, follow `docs/page-map.md`. If that doesn't cover it, leave it out and list it.

### Never publish

- Sample data from the design. Never make up a quote. The three couples' letters on the homepage are real, from the old site, and Gil said yes to them (28 Dec 2026): leave their words exactly as they are.
- Anything in the PDFs marked GIL FIRST or waiting for an answer. Leave it out and list it.
- Claims the PDFs say to avoid ("original", "pioneers", "since 1999"), even where the design has them.

New pages are allowed (the user, 28 Dec 2026). Never create a new event.

### Old design

Replace old colours, fonts, sizes and decoration with the new tokens. Delete old styles, components and images only when a search shows nothing uses them.

### Each page

1. List everything on the current page, including parts that show only sometimes: errors, empty lists, logged in or out, already booked, sold out. Nothing may get lost.
2. Build the new look for phone, tablet and desktop. Pages that weren't drawn follow the last section of `docs/design-system.md`.
3. Update the static text from the content PDF, and the SEO wording that lives in the code.
4. Add a row to `dynamic-content.md` for every text, picture, icon or SEO value that comes from the database. Its columns are in `docs/page-map.md`.

### Each batch

- One batch at a time. Stop afterwards and wait for "next".
- Run lint, type check, tests and build. Open every page at 390, 768 and 1440 px, compare it with `screens/`, and use each form, filter, menu and button.
- Test on localhost with test data only. Never send a blast, email or SMS to real people, take a real payment, or close or cancel a real event. The local `fastmatch_dev` database holds real members, so don't test on it.
- Report: screenshots, files changed, every changed line that isn't markup, style or static text and why, what was left out, and questions for the user or Gil.
- One commit on `redesign`. Never push or deploy.
