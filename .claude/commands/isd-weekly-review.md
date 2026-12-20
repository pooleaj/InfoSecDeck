Run InfoSecDeck's weekly content review.

Arguments: `$ARGUMENTS` — optional focus (`certs`, `tools`, `events`, `market`) and/or `dry-run`.

1. Read `docs/weekly-research-agent.md` completely and follow it exactly. It defines what you may edit,
   the sourcing rules, this week's rotation slice, the procedure, and the PR template.
2. If no focus was given, pick the slice from the rotation using the current ISO week number mod 4.
3. With `dry-run`, do the research and print the report (the PR body) but do not create a branch, commit, or PR.
4. Otherwise create branch `content/YYYY-MM-DD`, make the changes in `data/*.js`, run
   `node tools/validate-data.js` and `npx playwright test`, commit, push the branch, and open the PR with
   `gh pr create`. Never merge and never push to `main`.
5. Finish by telling the owner: the PR link (or the dry-run report), how many changes, and what needs their decision.
