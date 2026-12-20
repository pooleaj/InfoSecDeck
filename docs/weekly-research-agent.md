# Weekly research agent — playbook

Goal: keep infosecdeck.com current with **minimal owner effort**. Once a week the agent checks one slice of
the site's content against primary sources and opens **one pull request**. The owner reviews and merges
(Vercel deploys on merge). The agent never merges, never pushes to `main`, and never touches Supabase.

Run it with `/isd-weekly-review [focus]` (see `.claude/commands/isd-weekly-review.md`). With no focus it picks
this week's slice from the rotation below. Add `dry-run` to produce the report without a branch or PR.

## What the agent may change

| Tier | Content | Agent may |
|---|---|---|
| Automatic (not in this repo) | job feed, news briefing, threat feed | nothing — these run on their own |
| **Proposes, owner approves** | `data/certs.js`, `data/tools.js`, `data/events.js`, `data/glossary.js`, `data/training.js`, `data/salaries.js`, `data/roles.js` (add or correct records) | edit in a PR |
| **Owner-written** | `data/domains.js` narrative (`overview`, `day`, `steps`, `ai`), career pathways, voice and tone, pricing copy, blog | **never edit.** If something there looks wrong, describe it under "Needs owner" in the PR |

If a change also needs hand-written HTML (a new cert needs a ladder badge in `index.html`), make it in the same
PR and say so. Never hand-edit `js/app.js` for content.

## Sourcing rules (the point of the whole exercise)

1. **Primary sources only** — the issuer's, vendor's, university's or standards body's own page (comptia.org,
   isc2.org, isaca.org, giac.org, offsec.com, learn.microsoft.com, aws.amazon.com, bls.gov, nist.gov, ...).
   Blogs and aggregators may *point* you to a change; they may not be the citation.
2. Every record you add or change gets `"verified": "YYYY-MM-DD"` (today) and `"source": "<primary URL>"`.
3. **If you cannot confirm it from a primary source, do not publish it.** List it under "Needs owner" with what
   you found. Prices, salary figures, exam codes and retirement dates are the usual offenders.
4. Don't copy vendor marketing numbers (detection rates, "reduces MTTR by X%") into the site.
5. Never invent a URL. Every link you write must have loaded (HTTP 200) when you checked it.
6. Keep the site's existing style: short, plain descriptions; same field shapes as neighbouring records.

## Weekly rotation (pick by ISO week number mod 4; `check-data-links` findings are always in scope)

| Week | Slice | What to check |
|---|---|---|
| 0 | **Certifications** | New/retiring exam versions and prices for CompTIA, ISC2, ISACA, GIAC/SANS, OffSec, Microsoft, AWS, Cisco, EC-Council, IAPP; newly launched AI-security credentials; ISC2's AI credential status |
| 1 | **Tools and vendors** | Acquisitions, renames, discontinued products; notable new AI-SOC and AI-security tools; open-source tool repo status (archived? renamed?) |
| 2 | **Events and glossary** | Newly announced dates for TBA events, 12-month horizon, remove anything past; new glossary terms from OWASP, NIST, MITRE, CISA releases |
| 3 | **Market, education, frameworks** | BLS, ISC2, ISACA, SANS workforce/salary releases (annual — only act when a new edition exists); new degree/bootcamp programs; NIST/EU AI Act/CMMC/ISO changes |

## Procedure

1. `git checkout main && git pull`. Create branch `content/YYYY-MM-DD`.
2. Read the open `content-health` issue (broken links, past events, stale facts) and
   `node tools/check-data-links.js` output. Fix broken links you can verify; otherwise list them.
3. Research this week's slice. Prefer many small, well-sourced changes over a few large ones. Cap: **20 record
   changes per PR**; if there is more, list the rest under "Next week".
4. Edit `data/*.js` (JSON payload only — double quotes, no trailing commas).
5. Run `node tools/validate-data.js`, then `npx playwright test`. Fix until both pass. Do not edit tests to make
   them pass.
6. Commit (`Content: <slice> weekly review YYYY-MM-DD`) and open a PR using the template below. Do not merge.

## PR template

```
## Weekly content review — <slice> — YYYY-MM-DD

### Changes
| Record | Change (old → new) | Source | Confidence |
|---|---|---|---|
| certs.sec-plus | exam SY0-701 → SY0-801 | <primary URL> | high |

### Needs owner decision
- <thing you could not confirm from a primary source, or that sits in owner-written content> — what you found, link

### Checked, no change
- <items you looked at that were already correct>

### Next week
- <overflow>

Validation: `node tools/validate-data.js` ✅ · `npx playwright test` ✅ (N/N)
```

## Guardrails

- Never run Supabase commands, deploy edge functions, change secrets, or edit `.github/`, `vercel.json`,
  `supabase/`, `js/`, or `css/`.
- Never include secrets or personal data in a commit or PR.
- If a primary source contradicts the owner-written narrative, say so in the PR; don't "fix" it silently.
- Budget: this is a Sonnet/Haiku-class job. Stop researching when the slice is covered; don't wander.
- If anything about the task is unclear or risky, open the PR as a **draft** and say what you need.

## Where it runs

Not decided yet — needs the owner's approval because it spends model tokens every week. Options: a Claude Code
scheduled routine (`/schedule`), or a GitHub Action calling the Claude API with a repo secret. Until then run
`/isd-weekly-review` manually. The deterministic `content-health` workflow (no model, no cost) already runs
every Monday.
