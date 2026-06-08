# Design: Blog + LinkedIn Auto-Drafting System

**Date:** 2026-06-08
**Goal:** Restart the InfoSecDeck content cadence (2 posts/week to site + LinkedIn) after a 2-month gap, and automate the drafting so it stays consistent. Every post links readers back to InfoSecDeck.

## Background

Blog posts live in the Supabase `blog_posts` table and render on the Blog page (`#blog`), merged with a static `POSTS` fallback in `js/app.js`. Admins manage posts at Profile → Admin → Blog Posts (`_renderBlogAdminPanel()` + the blog editor modal). Posts with `published=false` show as **"Draft"** there.

LinkedIn posting has been manual: copy text from `branding/social-posts.html` (the "Social Post Library") into Buffer.

**Real `blog_posts` schema** (from `supabase/migrations/20260310_blog_posts.sql`):
`id, slug (unique), title, date_label, tag, body, published, created_at, updated_at`.
Note: the old `workflows/publish_blog_post.md` doc incorrectly referenced `body_md` and `excerpt` — neither exists. The doc and any tooling must use `body`, `date_label`, `tag`.

RSS feeds for topical relevance already exist in `supabase/functions/daily-briefing/index.ts`: The Hacker News, Bleeping Computer, The Record, Krebs on Security.

## Deliverables

### 1. `tools/publish_blog_post.py`
Python CLI that INSERTs a row into `blog_posts` via the Supabase REST API.
- Reads `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` from `.env`.
- Args: `--title`, `--slug`, `--body-file` (or `--body`), `--tag` (default `Article`), `--date-label` (default today, e.g. "June 8, 2026"), `--linkedin-file` (or `--linkedin`), `--publish` flag.
- **Default `published=false`** (draft). `--publish` sets `true` for immediate go-live.
- Stores the matching LinkedIn copy in the new `linkedin_text` column.
- On success prints the new post ID + reminder to review at Profile → Admin → Blog Posts.
- Handles duplicate-slug (409) with a clear message; non-zero exit on error.

### 2. LinkedIn storage
Migration `supabase/migrations/<date>_blog_linkedin.sql`:
`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS linkedin_text TEXT NOT NULL DEFAULT '';`
Run manually in the Supabase SQL editor (or via the `isd-deploy` skill).

Admin panel: add a **"Copy LinkedIn"** button to each post row in `_renderBlogAdminPanel()` that copies `linkedin_text` to clipboard, so blog + LinkedIn review in one place. Bump the `js/app.js` `?v=N` cache-buster.

### 3. `workflows/draft_post.md` (new SOP)
The repeatable instructions the drafter follows each run:
- **Topic selection:** alternate **timely** (top relevant headline from the daily-briefing RSS feeds) and **evergreen** (career theme: certs, salary, breaking in, interviews, homelab, domains).
- **Brand voice:** practical, no fluff, written by someone in the field.
- **Hard rule:** every post links to a relevant InfoSecDeck page/feature (e.g. cert roadmap, salary calculator, resume roaster, mock interview, daily briefing).
- **Output:** blog `body` + `linkedin_text`, saved via `publish_blog_post.py` as a **draft** (never auto-publish).
- Also fix the legacy `workflows/publish_blog_post.md` to match the real schema and point Method 2 at the now-real tool.

### 4. Scheduled drafter (2×/week)
A cron'd Claude agent that runs `draft_post.md` twice weekly (proposed Tue & Fri ~9am) → 1 draft each run = 2/week.
- **Runner decided at setup:** (a) local cron on the Mac running `claude` headless, or (b) cloud routine via `/schedule`. Either way the runner needs `SUPABASE_SERVICE_KEY` in its environment.
- All other deliverables are runner-agnostic.

### 5. Immediate batch
Draft **4 posts** now (blog + LinkedIn each), saved as drafts via the tool — two weeks of content waiting in the admin panel for review/publish.

## Out of scope (YAGNI)
- Auto-publishing without human review.
- Automated LinkedIn API posting (stays copy-to-Buffer).
- Image/OG-card generation per post.

## Risks / edge cases
- **Secret in runner env** — the scheduled runner must have `SUPABASE_SERVICE_KEY`; without it, drafting fails. Decided at setup.
- **Duplicate slugs** — tool surfaces the 409 clearly; drafter generates date-suffixed slugs if needed.
- **Markdown rendering** — front-end uses a basic renderer; keep bodies to headings/paragraphs/lists, avoid complex tables/custom HTML.
