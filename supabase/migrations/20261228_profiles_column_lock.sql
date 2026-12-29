-- profiles: limit writable columns.
--
-- Row-level security already restricts members to their own row. This adds column-level grants so
-- members can write only the profile fields the app itself saves (js/auth.js, js/app.js). Plan and
-- billing columns are written by the edge functions and the Stripe webhook, which use the service
-- role and are unaffected.
--
-- Applied manually in the Supabase SQL editor on 2026-12-29.
-- Rollback: grant insert, update on public.profiles to authenticated;

revoke insert, update on public.profiles from authenticated, anon;

grant insert (id, name, username, curr_role, target_role, experience, location, bio, saved_salary,
              my_certs, career_ladder, pitch, quiz_results, has_resume, updated_at)
  on public.profiles to authenticated;

grant update (id, name, username, curr_role, target_role, experience, location, bio, saved_salary,
              my_certs, career_ladder, pitch, quiz_results, has_resume, updated_at)
  on public.profiles to authenticated;
