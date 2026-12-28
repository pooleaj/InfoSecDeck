# InfoSecDeck — Project Instructions

InfoSecDeck is a free cybersecurity career resource platform (https://infosecdeck.com).
This file is the architecture map and the rules for working in this repo. See
[`README.md`](README.md) for the public overview.

## Stack — deliberately no-build

Vanilla JS single-page app on Supabase + Vercel. **No framework, no bundler, no
TypeScript, no npm build step for the app.** Keep it that way — it's the same bar as
the sibling projects (PathfinderEDU, LEAP Solutions).

- `index.html` — all page content as `.page` divs (direct children of `<body>`)
- `js/app.js` — all application logic (~8.9k lines; one file by design)
- `data/*.js` — **all site content** (certs, domains, roles, glossary, tools, events, training, salaries, per-page titles and descriptions in `pages.js`) as
  JSON payloads on `window.ISD_DATA`, loaded before `app.js`. Each record can carry `verified` (date) and
  `source` (URL). Edit content here, not in `app.js`, then run `node tools/validate-data.js`.
- `js/auth.js` — Supabase auth
- `css/styles.css` — all styling
- `fonts/` — self-hosted Space Grotesk and JetBrains Mono (woff2, `@font-face` at the top of `styles.css`). Don't add a Google Fonts link.
- `supabase/` — Postgres migrations + Deno/TS edge functions
- `vercel.json` — security headers + immutable asset caching

## Hard rules

1. **Vanilla JS only.** No libraries/frameworks. External deps come via CDN
   (`@supabase/supabase-js`, Lottie) — don't add a package manager for the frontend.
2. **Cache-bust on every asset change.** When you edit `js/app.js`, `js/auth.js`, or
   `css/styles.css`, bump that asset's `?v=N` on its tag in `index.html`. Vercel serves
   `/js/*` and `/css/*` as `immutable`, so a stale `?v` means users keep the old file.
   (Automatable via `.claude/hooks/cache-bust.sh` — see below.)
3. **Don't reintroduce stray files to the repo root.** Screenshots, exports, social/
   brand source art go in `_local/` or `branding/` (both gitignored). Only runtime
   assets (`favicon.svg`, `og-image.png`, `sitemap.xml`) live in root.
4. **Content lives in `data/*.js`.** Edit certs, tools, glossary, events, etc. there and run
   `node tools/validate-data.js` (also part of `npx playwright test` and CI). No `?v` bump needed for data.
   The certification ladder grid is data too: `data/ladder.js` places each cert badge (row = tier, column =
   domain) and `renderCertLadder` in `js/app.js` draws it. A new cert needs a record in `certs.js` and, to show on the
   ladder, an entry in `ladder.js` (`node tools/validate-data.js --ladder` lists certs without a badge). Domain cards and
   pricing/marketing copy are still hand-written HTML in `index.html`.
5. **Secrets only in `.env`** (gitignored). Document every var in `.env.example`.

## Icons (no emoji in the UI)

Icons are Lucide SVGs in the sprite at the top of `index.html` (`<svg class="ic"><use href="#i-NAME"/></svg>`).
`data/icons.js` maps emoji to sprite icons, and `ISD_ICONS` in `js/app.js` swaps any emoji that reaches the page
(data files, JS templates, toasts, AI output) for its icon, so content may still contain emoji. To add an icon, add a
`<symbol id="i-NAME">` to the sprite and a map entry; `node tools/validate-data.js` checks every mapped icon exists.
Don't introduce emoji that aren't in the map (they'd render as text emoji). Typographic glyphs (★ ✓ ✕ arrows) are fine.

## Page architecture

- `showPage(p)` hides all `.page` divs, shows `#page-{p}` (sets inline `display:block`),
  closes any open modal, resets `body.overflow`, then calls the optional per-page init
  hook `_pageInits[p]()`.
- Routing is **path based**: every page has a real URL (`/glossary`, `/cert-rankings`, `/domains/soc`,
  `/home-lab/lab-siem`), pushed by `showPage()` with the History API. Paths live in `data/pages.js` (`p`, default
  the page id), which also holds each page's tab title, meta description and `noindex` flag. Old `#hash` links
  (`/#glossary`, `/#domain-soc`) still work and are rewritten to the path on load. Blog posts and Stripe returns stay
  query based (`/?post=slug`, `/?checkout=success#pricing`).
- `vercel.json` rewrites each of those paths to `index.html` — an **explicit list, not a catch-all**, so
  `/sitemap.xml`, `/og-image.png` etc. are never rewritten. `serve.json` is the same list for `npx serve` (local dev and
  CI), and `sitemap.xml` lists every indexable path. All three are generated: after changing `data/pages.js` (a new page,
  a path) or adding a domain or lab, run `node tools/sync-routes.js`; `node tools/validate-data.js` fails if they drift.
  A new page needs a `data/pages.js` entry (title, description, path) and a `#page-{id}` div in `index.html`.
- Asset URLs in `index.html` are root-absolute (`/js/app.js`), because pages are served from nested paths.
- Related pages share a tab strip (`_HUBS` in `app.js`: resume tools, interview practice, certifications) and one nav entry.
- Retired page ids are mapped in `_PAGE_ALIASES` so old links land somewhere sensible.
- Register page setup by assigning `_pageInits.{page} = function(){…}` near the end of
  `app.js`. Many later features wrap an existing init to add behavior — follow that
  pattern rather than editing the original.

## localStorage keys

`isd_dc` (daily challenge), `isd_streak`, `isd_cert_prog`, `isd_profile`,
`isd_radar`, `isd_mock_history`, `isd_briefing`, `isd_cookie_consent` (accepted | declined), `isd_terms` (the Terms version the member
agreed to). Prefix new keys with `isd_`.

## Backend (Supabase)

- Migrations in `supabase/migrations/` are **timestamped and applied manually in the
  Supabase SQL editor** — not via `db push`.
- Edge functions in `supabase/functions/`. Cron/webhook-triggered functions
  (`stripe-webhook`, `ingest-remote-jobs`, scheduled jobs) deploy with `--no-verify-jwt`.
- Single project ref: `eaynqvgeqdnaswwuwbha` (no dev/demo/prod matrix).
- Env vars consumed by functions: see `.env.example`; set with `supabase secrets set`.
- Key tables: `profiles` (plan, stripe_customer_id, purchases, has_resume),
  `feature_usage` (rate limits), `feedback_*`, `jobs`/`jobs_preview`, `blog_posts`.
- **Cipher** (the AI career guide, `#page-cipher`, nav Career > Talk to Cipher): edge function `career-advisor`
  (actions `status` / `start` / `message` / `finish` / `abandon`), table `advisor_sessions` (migration
  `20261221_advisor_sessions.sql`, written only by the function). Free 1 / Pro 3 conversations a month
  (`feature_usage`, feature `advisor`, counted at start). Turns run on `CLAUDE_MODEL_FAST` (thinking disabled), the
  recommendation on `CLAUDE_MODEL_SMART`. It reads `data/domains.js`, `roles.js`, `certs.js` from infosecdeck.com so it
  can only recommend paths and certs that exist on the site. The assistant is always an AI career guide, never a counselor.
  Members are met where they are: on `start` the function reads their profile (current role, experience, target role,
  certs held or in progress), stores a snapshot in `advisor_sessions.context` (migration `20261222_advisor_context.sql`),
  writes a personal opening, and feeds it to every turn and the synthesis (`stage`: starting | experienced). The result
  carries `profile_suggestions`; the client (`cxPrefillProfile`) fills the profile form for review, and nothing is saved
  until the member presses Save profile. The chat panel is bottom-anchored (`#cx-chat`, `.cx-log > :first-child { margin-top: auto }`).
- **Privacy and consent.** The Google Analytics tag loads only after the visitor accepts the cookie banner
  (`loadAnalytics` / `stopAnalytics` in `index.html`; `openCookieSettings()` reopens the banner). Sign-up (Google, magic
  link, password) needs the Terms box ticked (`_requireTerms` in `js/auth.js`); the version is `TERMS_VERSION` — bump it,
  and the "Last updated" dates on the Privacy and Terms pages, together when the legal text changes. Profile > Your Data
  downloads a member's data, deletes saved analyses / Cipher conversations, and deletes the account through the
  `delete-account` function (cancels Stripe subscriptions, then deletes the auth user; FKs cascade).
- Edge functions that act for a member (`create-checkout-session`, `create-portal-session`, `delete-account`) take the user
  from the verified JWT, never from the request body.
- AI/paid features are rate-limited (`feature_usage`: free 3/mo, pro 30/mo). Don't call
  Claude before checking the limit; return `_usageInfo` on success.

## Working in this repo

- `.claude/commands/isd-deploy.md` — `/isd-deploy [function...]` deploys edge functions
  in the right order with the right JWT flags.
- `.claude/hooks/cache-bust.sh` — auto-bumps `?v=N` on asset edits (requires the
  PostToolUse hook in `.claude/settings.json` to be enabled).
- Run locally with `npx serve .` (not `file://` — fetch/auth break).
- CI: `.github/workflows/health.yml` runs Playwright smoke tests on every page route.
