# Workflow: Publish a Blog Post

## Objective
Publish a new blog post to InfoSecDeck so it appears on the Blog page for all users.

## Schema (source of truth)
The `blog_posts` table columns are:
`slug` (unique), `title`, `date_label` (display date string, e.g. "June 8, 2026"),
`tag` (e.g. Career, News, Article), `body` (**HTML** — rendered directly into the page),
`linkedin_text` (matching LinkedIn post, copied into Buffer manually),
`published` (boolean), `created_at`, `updated_at`.

> Note: `body` is **HTML**, not Markdown. Use `<p>`, `<h3>`, `<ul><li>`, `<a href>`.
> Keep it simple — no complex tables or scripts. Defined in
> `supabase/migrations/20260310_blog_posts.sql` + `20260608_blog_linkedin.sql`.

## Method 1 — Admin Panel (Preferred)

1. Open https://infosecdeck.com and log in with your admin account.
2. Navigate to the Profile page (`#profile`).
3. Scroll to the **Admin — Blog Posts** panel at the bottom.
4. Click **+ New Post** and fill in: `title`, `slug` (lowercase, hyphens only),
   `date_label`, `tag`, `body` (HTML), `LinkedIn post`, and the `Published` checkbox.
5. Click **Save Post**.
6. Drafts (Published unchecked) show as **"Draft"** in the panel. Click **Edit** to
   refine, or check Published + Save to go live. Use **Copy LinkedIn** to grab the
   LinkedIn text for Buffer.
7. Navigate to the Blog page (`#blog`) and confirm the post appears.

## Method 2 — CLI tool (`tools/publish_blog_post.py`)

For drafting from the terminal or bulk publishing. Stdlib-only (no pip install).

**Prerequisites:** `.env` contains `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`.

```bash
# Create a DRAFT (default — review in admin panel before going live)
python tools/publish_blog_post.py \
  --title "Your Post Title" \
  --slug "your-post-slug" \
  --body-file .tmp/post_body.html \
  --tag "Career" \
  --date-label "June 8, 2026" \
  --linkedin-file .tmp/post_linkedin.txt

# Publish immediately (skip review)
python tools/publish_blog_post.py --title ... --slug ... --body-file ... --publish
```

Default behaviour creates a **draft** (`published=false`). Add `--publish` to go live.
The tool prints the new post ID and a review/live URL.

## Method 3 — Manual SQL (last resort)

Run in the Supabase SQL editor at https://supabase.com/dashboard/project/eaynqvgeqdnaswwuwbha/sql:

```sql
INSERT INTO blog_posts (title, slug, date_label, tag, body, linkedin_text, published)
VALUES (
  'Your Post Title',
  'your-post-slug',
  'June 8, 2026',
  'Article',
  '<p>Your HTML content here.</p>',
  'Matching LinkedIn post text. https://infosecdeck.com',
  false
);
```

## Verification
1. For drafts: confirm the row shows as **Draft** in Profile -> Admin -> Blog Posts.
2. For published: navigate to https://infosecdeck.com/#blog, confirm the card appears,
   click it, and confirm the full content renders.

## Edge Cases
- **Post not appearing**: The Blog page merges Supabase `_dbPosts` (published only) with
  the static `POSTS` fallback. If `published=false` it is filtered out — expected for drafts.
- **Duplicate slug**: Supabase throws a unique-constraint error (the tool reports it clearly).
  Choose a different slug.
- **Body not rendering right**: `body` is injected as HTML. Avoid `<script>` and complex tables.

## Notes
- The static `POSTS` fallback in `js/app.js` only contains the "Welcome" post. All real
  posts live in Supabase.
- To auto-draft posts on a schedule (2/week), see `workflows/draft_post.md`.
