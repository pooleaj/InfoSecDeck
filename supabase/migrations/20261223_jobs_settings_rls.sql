-- Lock down public.jobs and public.settings.
-- Applied to the live project on 2026-12-21; kept here so the repo matches the database.
-- Idempotent, safe to re-run.
--
-- Before this, both tables had Row Level Security off and the default Supabase grants, so the public
-- anon key (it ships in js/auth.js) could insert, update, delete or truncate them, including through
-- the auto-updatable jobs_preview view. Nothing client-side needs write access:
--   * the site only reads jobs_preview,
--   * every edge function that touches jobs/settings (ingest-remote-jobs, get-job-apply-url,
--     stripe-webhook) uses the service-role key, which bypasses RLS.
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.jobs, public.settings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.jobs_preview FROM anon, authenticated;
-- jobs_preview keeps SELECT for anon/authenticated (granted in 20260313_jobs.sql); it is the only public read path.
