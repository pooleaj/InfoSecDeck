# Content research agent — playbook

Goal: keep infosecdeck.com current with **minimal owner effort**. Once a month the agent sweeps all of the
site's reference content against primary sources and opens **one pull request**. Once a week it also drafts
**one blog post** for the owner to publish. The owner reviews and approves (merging the PR deploys to Vercel;
publishing a blog draft happens in the admin panel). The agent never merges, never pushes to `main`, and never
publishes anything live on its own.

Run the monthly sweep with `/isd-weekly-review [focus]` (see `.claude/commands/isd-weekly-review.md`; the
command name is historical). With no focus it covers every slice below. Add `dry-run` to produce the report
without a branch or PR. The free, model-less `content-health` workflow still runs every Monday and opens an
issue for broken links, past events and stale facts, so problems surface between sweeps.

## Owner decisions that shape the content (Dec 2026)

- **Tone: encouraging.** Be honest about the market, but frame it as "here is how to stand out", never as discouragement.
- **AI Security is its own domain.** Don't fold it into other domains or demote it.
- **Announced-but-unavailable certifications are listed, labelled "Coming <date>"** (see "Coming soon" below).
- **No affiliate or promotional placements** (NordVPN/NordPass were removed). Don't add vendor promos or affiliate links.
- **Soften what you cannot source.** No "market leader", "most popular", "industry-leading", unsourced counts, or vendor performance metrics.
- **Community pages (Reviews, Wall of Wins, Feature Requests) are left alone.**

## What the agent may change

| Tier | Content | Agent may |
|---|---|---|
| Automatic (not in this repo) | job feed, news briefing, threat feed | nothing — these run on their own |
| **Proposes, owner approves** | `data/certs.js`, `data/tools.js`, `data/events.js`, `data/glossary.js`, `data/training.js`, `data/salaries.js`, `data/roles.js`, `data/ladder.js` (add or correct records) | edit in a PR |
| **Drafts, owner publishes** | blog posts | write a draft under `content/blog/` (see "Weekly blog draft") |
| **Owner-written** | `data/domains.js` narrative (`overview`, `day`, `steps`, `ai`), career pathways, voice and tone, pricing copy, the existing blog posts | **never edit.** If something there looks wrong, describe it under "Needs owner" in the PR |

A new cert that should appear on the ladder also needs an entry in `data/ladder.js` (row = tier, column = domain;
see the header comment there). Domain cards and pricing copy in `index.html` are owner-written; don't edit them.
Never hand-edit `js/app.js` for content.

## Sourcing rules (the point of the whole exercise)

1. **Primary sources only** — the issuer's, vendor's, university's or standards body's own page (comptia.org,
   isc2.org, isaca.org, giac.org, offsec.com, learn.microsoft.com, aws.amazon.com, bls.gov, nist.gov, ...).
   Blogs and aggregators may *point* you to a change; they may not be the citation.
2. Every record you add or change gets `"verified": "YYYY-MM-DD"` (today) and `"source": "<primary URL>"`.
3. **If you cannot confirm it from a primary source, do not publish it.** List it under "Needs owner" with what
   you found. Prices, salary figures, exam codes and retirement dates are the usual offenders.
4. Don't copy vendor marketing numbers (detection rates, "reduces MTTR by X%", "industry-leading") into the site.
5. Never invent a URL. Every link you write must have loaded (HTTP 200) when you checked it.
6. Keep the site's existing style: short, plain descriptions; same field shapes as neighbouring records.
7. No emoji in new text. The site shows icons instead; if a record needs one, use only emoji listed in `data/icons.js`.

## Coming soon (announced, not yet available)

A credential the issuer has officially announced but that cannot be taken yet may be listed, using only dates the
issuer states:
- `issuer` ends with `· Coming <Month YYYY>` (or `· Announced, date TBA` if the issuer gave none).
- `desc` starts with `Not yet available.` and then says what the issuer announced.
- `source` is the issuer's announcement page; `verified` is today.
- Do not state a price, exam code, or domain coverage the issuer has not published.
- Each month, re-check every "Coming" record: when it becomes available, update the labels; if the issuer
  withdrew or changed it, fix it and say so in the PR.

## Monthly sweep (cover every slice; `check-data-links` findings are always in scope)

| Slice | What to check |
|---|---|
| **Certifications** | New/retiring exam versions and prices for CompTIA, ISC2, ISACA, GIAC/SANS, OffSec, Microsoft, AWS, Cisco, EC-Council, IAPP; newly launched or newly announced AI-security credentials; status of every "Coming" record |
| **Tools and vendors** | Acquisitions, renames, discontinued products; notable new AI-SOC and AI-security tools; open-source tool repo status (archived? renamed?) |
| **Events and glossary** | Newly announced dates for TBA events, 12-month horizon, remove anything past; new glossary terms from OWASP, NIST, MITRE, CISA releases |
| **Market, education, frameworks** | BLS, ISC2, ISACA, SANS workforce/salary releases (annual — only act when a new edition exists); new degree/bootcamp programs; NIST/EU AI Act/CMMC/ISO changes |

### Coverage floor (a sweep is not "done" after checking only what looks stale)

`check-data-links` reporting no stale facts means the records were re-verified recently, not that the sources are
unchanged. Every sweep must still spot-check each slice against a primary page it loads in that run:

- **Certifications:** every "Coming" record, plus at least 8 other cert records, oldest `verified` date first (exam
  code, price, retirement date, renewal terms).
- **Tools and vendors:** every tool with no `verified` date, plus at least 8 others, oldest first (still sold under
  that name? acquired? open-source repo archived or renamed?).
- **Events and glossary:** every event inside the next 90 days or still "TBA", and at least 5 glossary terms that
  cite a framework or standard (OWASP, NIST, MITRE, CISA).
- **Market, education, frameworks:** confirm whether a new edition exists of each annual source named in the table;
  act only when it does.

Finding nothing to change is a valid outcome, but the PR (or the final report when no PR is opened) must still say
per slice what was checked and what the source showed, under "Checked, no change". If a slice was not covered, say
so and why. Never report "no changes" without that list.

## Standing items for the next sweep (remove each once resolved)

- **CompTIA Security+ price.** `certs.sec-plus` says ~$404. A research pass reported $439 on CompTIA's voucher
  page, but CompTIA renders prices in the browser. Their V8 page and certification page show no price (checked
  2026-12-28), so this still needs a human to read the voucher or cart page. Update the record only from a price a
  CompTIA page actually showed, and say what you found.
- **picoCTF link.** `picoctf.org` (and its `www`, `play` and `.com` variants) did not resolve from the cloud agent or
  a local machine on 2026-12-28. Re-check; if it is still unreachable, flag the `events.picoCTF` record under
  "Needs owner decision" rather than deleting it.
- **TryHackMe price** is unconfirmed; leave prices out of site copy unless a primary page shows one.

## Procedure

1. `git checkout main && git pull`. Create branch `content/YYYY-MM-DD`.
2. Read the open `content-health` issue (broken links, past events, stale facts) and
   `node tools/check-data-links.js` output. Fix broken links you can verify; otherwise list them.
3. Research every slice. Prefer many small, well-sourced changes over a few large ones. Cap: **30 record
   changes per PR**; if there is more, list the rest under "Next month".
4. Edit `data/*.js` (JSON payload only — double quotes, no trailing commas).
5. Run `node tools/validate-data.js`, then `npx playwright test`. Fix until both pass. Do not edit tests to make
   them pass.
6. Commit (`Content: monthly review YYYY-MM-DD`) and open a PR using the template below. Do not merge.

## PR template

```
## Monthly content review — YYYY-MM-DD

### Changes
| Record | Change (old → new) | Source | Confidence |
|---|---|---|---|
| certs.sec-plus | exam SY0-701 → SY0-801 | <primary URL> | high |

### Needs owner decision
- <thing you could not confirm from a primary source, or that sits in owner-written content> — what you found, link

### Checked, no change
- <items you looked at that were already correct>

### Next month
- <overflow>

Validation: `node tools/validate-data.js` ✅ · `npx playwright test` ✅ (N/N)
```

## Weekly blog draft

One post a week, drafted for the owner to review and publish. The agent never publishes live.

- **Topic:** pick from what the site's own data and the latest sweep surfaced: a new or retiring cert, a new
  workforce report, a security framework change, a "how to start" guide, a lab walkthrough. One topic per post. Check
  existing slugs so you don't repeat one.
- **Voice:** encouraging, plain, practical, for career changers, students and early-career practitioners.
  600–800 words. No hype, no promotion, no affiliate links.
- **Facts:** every number, date, price or name comes from a primary source you loaded, and the post lists its
  sources at the bottom. If you cannot confirm a fact, leave it out.
- **Format:** HTML body in the same style as existing posts (`<p>`, `<h3>`, `<ul>`/`<ol>`; internal links use
  `onclick="showPage('x');closePost();"`). `tag` is one of: Site Update, Certifications, Career Paths,
  Resume & Job Search, Career Advice, News. Also write a short LinkedIn text for the post.
- **Where it goes:** `content/blog/YYYY-MM-DD-<slug>/` containing `body.html`, `linkedin.txt` and `meta.json`
  (`title`, `slug`, `tag`, `date_label`). Open one PR per post (branch `blog/YYYY-MM-DD`) so the owner can
  read it like any other change.
- **Publishing:** the owner publishes it by running
  `python3 tools/publish_blog_post.py --title ... --slug ... --body-file content/blog/.../body.html --tag ... --linkedin-file content/blog/.../linkedin.txt`
  (creates an unpublished draft in Supabase), then reviewing and publishing it in Profile → Admin → Blog Posts.
  The agent does not run that tool against production unless the owner has said so.

## Guardrails

- Never run Supabase commands, deploy edge functions, change secrets, or edit `.github/`, `vercel.json`,
  `supabase/`, `js/`, or `css/`.
- Never include secrets or personal data in a commit or PR.
- If a primary source contradicts the owner-written narrative, say so in the PR; don't "fix" it silently.
- Budget: this is a Sonnet/Haiku-class job. Stop researching when the slice is covered; don't wander.
- If anything about the task is unclear or risky, open the PR as a **draft** and say what you need.

## Where it runs

Two Claude Code scheduled routines (owner-approved 2026-12-20): the monthly sweep on the 2nd of each month and the
weekly blog draft on Thursdays, both on the Default cloud environment. That environment must have **Full network
access**: with a restricted allowlist the agents cannot resolve the primary-source sites and stop without writing
anything (this happened on 2026-12-24 and 2026-12-28 until the setting was changed). Manual runs: `/isd-weekly-review`
or the routine's "Run now". The deterministic `content-health` workflow (no model, no cost) runs every Monday.
