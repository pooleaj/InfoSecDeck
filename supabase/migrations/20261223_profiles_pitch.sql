-- Professional Pitch (profile page) now syncs across devices.
-- Run manually in the Supabase SQL editor. Safe to run more than once.
-- The site works before and after this runs: js/auth.js retries without `pitch` while the column is missing.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS pitch TEXT NOT NULL DEFAULT '';
