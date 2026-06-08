# Workflow: Draft a Post (auto-drafter, 2x/week)

## Objective
Produce ONE high-quality blog post + matching LinkedIn post and save it as a
**draft** to InfoSecDeck, so the owner can review and publish from the admin panel.
This runs twice a week (e.g. Tue & Fri) to keep the site and LinkedIn active.

**Never auto-publish.** Always save as a draft (`published=false`).

## Required tools
- `tools/publish_blog_post.py` — saves the draft to Supabase.
- The daily-briefing RSS sources for topical relevance:
  - https://feeds.feedburner.com/TheHackersNews (The Hacker News)
  - https://www.bleepingcomputer.com/feed/ (Bleeping Computer)
  - https://therecord.media/feed (The Record)
  - https://krebsonsecurity.com/feed/ (Krebs on Security)

## Topic selection (alternate each run)
Keep a simple memory of the last topic type used and alternate:

- **Timely (news-driven):** Pull current headlines from the RSS feeds above. Pick ONE
  story that a cybersecurity *career* audience cares about (a breach, a new threat
  technique, a regulation, a hiring/skills trend). Angle it as "what this means for
  your career / how to skill up," not just news reporting.
- **Evergreen (career-driven):** Pick a durable theme — certifications, salary
  negotiation, breaking into the field, interview prep, homelab projects, a specific
  domain (SOC, Cloud, GRC, IAM, AppSec, Pentest, DFIR, AI Security).

Avoid repeating a slug/topic already in `blog_posts` (the tool reports duplicate slugs).

## Brand voice
- Practical, direct, no fluff. Written by someone actually in the field.
- Short paragraphs, scannable. Concrete advice over platitudes.
- 500–900 words for the blog body.

## HARD RULE — always link back to InfoSecDeck
Every post must point readers to a relevant InfoSecDeck page/feature. Match the topic:
| Topic | Link to |
|-------|---------|
| Certifications | cert roadmap / Cert ROI Calculator (`#certs`) |
| Salary | Salary Calculator (`#salary`) |
| Resume | Resume Roaster (`#roaster`) |
| Interviews | AI Mock Interview (`#mock`) / Interview Prep (`#interview`) |
| Breaking in / paths | Career Ladder (`#ladder`) / Career Quiz (home) |
| Domains | the relevant domain page (`#domain-{id}`, e.g. `#domain-aisec`) |
| News / threats | Daily Briefing (`#news`) |
| Homelab | Homelab guide (`#homelab`) |
Base URL is https://infosecdeck.com (e.g. `https://infosecdeck.com/#certs`).

## Output format
- **Body**: HTML (not Markdown). Use `<p>`, `<h3>`, `<ul><li>`, `<a href="…">`.
  Include at least one in-body link to the matched InfoSecDeck page.
- **LinkedIn text**: 120–200 words, hook-first, 2–4 relevant hashtags, ending with a
  link to the matched InfoSecDeck page. Plain text (LinkedIn ignores HTML).
- **Slug**: lowercase-hyphenated, descriptive; add a short date suffix if a clash is likely.
- **Tag**: one of Career, News, Article (match the topic).

## Steps
1. Decide topic type (alternate from last run). Gather material (fetch RSS for timely).
2. Write the blog body (HTML) and the LinkedIn post. Verify the InfoSecDeck link is present.
3. Save both to `.tmp/` and run the tool as a DRAFT:
   ```bash
   python tools/publish_blog_post.py \
     --title "…" --slug "…" --tag "…" \
     --body-file .tmp/draft_body.html \
     --linkedin-file .tmp/draft_linkedin.txt
   ```
   (No `--publish` — this stays a draft.)
4. Confirm the tool printed `OK: DRAFT`. Report the title + slug to the owner.

## Edge cases
- **Duplicate slug**: the tool exits with a clear message — adjust the slug and retry.
- **Missing secrets**: if `SUPABASE_SERVICE_KEY` isn't in the runner's env, the tool
  fails. The scheduled runner must have `.env` (or the env var) available.
- **RSS unreachable**: fall back to an evergreen topic for that run.

## Verification
The new draft appears in Profile -> Admin -> Blog Posts marked **Draft**, with a
**Copy LinkedIn** button for the LinkedIn text.
