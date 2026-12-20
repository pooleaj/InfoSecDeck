# InfoSecDeck

A free cybersecurity career resource platform — career-path mapping across 15 security
domains, 80+ certifications, interview prep, salary data, an AI resume roaster, a live
job board, and a daily threat-intel briefing.

Live: **https://infosecdeck.com**

## Stack

Deliberately a **no-build** stack — same bar as its sibling projects (PathfinderEDU,
LEAP Solutions):

- **Frontend** — vanilla JS single-page app, no framework, no bundler, no TypeScript
  - [`index.html`](index.html) — all page content as `.page` divs
  - [`js/app.js`](js/app.js) — all application logic
  - [`js/auth.js`](js/auth.js) — Supabase auth
  - [`css/styles.css`](css/styles.css) — all styling
- **Backend** — [Supabase](supabase/) (Postgres + RLS, Auth, Edge Functions in Deno/TS)
- **Payments** — Stripe (Checkout + webhooks)
- **Email** — Resend
- **AI** — Anthropic Claude (resume roaster, mock interview, daily briefing)
- **Hosting** — Vercel (static + serverless), security headers in [`vercel.json`](vercel.json)

## Running locally

No install step for the app itself — it's static files. Serve the root over HTTP
(opening `index.html` via `file://` breaks fetch/auth):

```bash
npx serve .          # then open http://localhost:3000
```

Edge functions and DB run against the hosted Supabase project; to develop them locally
use the Supabase CLI (`supabase start`, `supabase functions serve`).

## Conventions

- **Cache-busting:** every change to `js/app.js` or `css/styles.css` must bump the
  `?v=N` query param on its `<script>`/`<link>` tag in `index.html`. Vercel serves
  `/js/*` and `/css/*` as `immutable`, so a stale `?v` means users keep the old file.
  (Automated by the `.claude/` cache-bust hook.)
- **Pages:** `showPage(p)` hides all `.page` divs and shows `#page-{p}`; per-page setup
  runs via the `_pageInits[p]()` hook map.
- **No new dependencies / no framework** — keep it vanilla.

See [`CLAUDE.md`](CLAUDE.md) for the full architecture map and contributor rules.

## Backend

- Migrations: [`supabase/migrations/`](supabase/migrations/) (timestamped, run in order)
- Edge functions: [`supabase/functions/`](supabase/functions/)
- Secrets: see [`.env.example`](.env.example); set via `supabase secrets set KEY=value`

## CI

Playwright smoke tests load every page route and fail on console errors — see
[`.github/workflows/health.yml`](.github/workflows/health.yml).
