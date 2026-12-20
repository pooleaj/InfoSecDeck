---
description: Deploy InfoSecDeck Supabase edge function(s) and migrations in the correct order
argument-hint: [function...]
---

Deploy Supabase edge functions for InfoSecDeck.

The project is linked to a single Supabase project: `eaynqvgeqdnaswwuwbha`
(there is no dev/demo/prod matrix). A bare `supabase functions deploy <name>`
targets this project.

Arguments: `$ARGUMENTS`
- Tokens = edge function names to deploy. If none are given, deploy the
  functions changed versus `main`.

Steps:

1. **Determine which functions to deploy.** If names were given, use them.
   Otherwise run `git diff --name-only main -- supabase/functions/` and derive
   the affected function directories.

2. **Deploy each function.** `supabase functions deploy <name>`.
   - Functions invoked by cron/webhooks without a user JWT must be deployed
     with `--no-verify-jwt` (e.g. `ingest-remote-jobs`, `stripe-webhook`,
     and other publicly-triggered endpoints). When unsure whether a function
     verifies its own auth, check its `index.ts` before choosing the flag.

3. **Migrations are run manually.** InfoSecDeck migrations in
   `supabase/migrations/` are applied by hand in the Supabase SQL editor, not
   via `db push`. If a migration changed versus `main`, do NOT auto-push —
   surface the file path and remind the user to run it in the SQL editor.

4. **Secrets.** New env vars referenced by a function must exist as Supabase
   secrets (`supabase secrets set KEY=value`) before it will work. Cross-check
   against `.env.example`.

5. **Report** what deployed and surface any failures or missing secrets.
