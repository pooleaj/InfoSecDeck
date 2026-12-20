Run InfoSecDeck's monthly content review.

Arguments: `$ARGUMENTS` — optional focus (`certs`, `tools`, `events`, `market`) and/or `dry-run`.

1. Read `docs/weekly-research-agent.md` completely and follow it exactly. It defines what you may edit,
   the owner's content decisions, the sourcing rules, the "Coming soon" convention, and the PR template.
2. With no focus, sweep every slice in the playbook. With a focus, cover only that slice.
3. With `dry-run`, do the research and print the report (the PR body) but do not create a branch, commit, or PR.
4. Otherwise create branch `content/YYYY-MM-DD`, make the changes in `data/*.js`, run
   `node tools/validate-data.js` and `npx playwright test`, commit, push the branch, and open the PR with
   `gh pr create`. Never merge and never push to `main`.
5. Finish by telling the owner: the PR link (or the dry-run report), how many changes, and what needs their decision.

(The weekly blog draft is a separate task, described under "Weekly blog draft" in the playbook.)
