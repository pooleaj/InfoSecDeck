-- Daily job ingest now runs from pg_cron instead of the GitHub Actions schedule.
-- Why: GitHub auto-disabled .github/workflows/daily-ingest.yml ("disabled_inactivity") after the
-- repo went quiet, so ingestion silently stopped on 2026-05-16.
-- APPLIED MANUALLY on 2026-12-20 via the SQL editor / `supabase db query --linked`.
--
-- ingest-remote-jobs now requires the x-cron-secret header (fails closed), so the secret must be
-- inside the cron command. The job below was created by copying the command from the existing
-- annual-renewal-reminder job and swapping the URL, so the secret never lived in this file.
-- To recreate from scratch, replace <CRON_SECRET> with the value of the CRON_SECRET function secret.

create extension if not exists pg_net;   -- net.http_post() lives here; it was not installed before

select cron.schedule(
  'ingest-remote-jobs-daily',
  '0 6 * * *',
  $$
  select net.http_post(
    url := 'https://eaynqvgeqdnaswwuwbha.supabase.co/functions/v1/ingest-remote-jobs',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '<CRON_SECRET>'),
    body := '{}'::jsonb
  ) as request_id;
  $$
);

-- annual-renewal-reminder has failed every day (pg_net was missing). It is PAUSED, not fixed:
-- send-annual-reminder has no de-duplication and no annual-plan filter, so enabling pg_net would
-- have emailed every Pro user daily for 23 days before renewal. Fix the function, then re-enable:
--   select cron.alter_job(1, active := true);
select cron.alter_job(1, active := false);
