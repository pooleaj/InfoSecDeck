-- Add LinkedIn copy storage to blog posts so the blog draft and its matching
-- LinkedIn post travel together and can be reviewed/copied from the admin panel.
ALTER TABLE blog_posts
  ADD COLUMN IF NOT EXISTS linkedin_text TEXT NOT NULL DEFAULT '';
