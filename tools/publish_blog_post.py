#!/usr/bin/env python3
"""
Publish (or draft) a blog post to InfoSecDeck's Supabase `blog_posts` table.

Stdlib only — no pip install required. Reads SUPABASE_URL and
SUPABASE_SERVICE_KEY from .env (same dir as repo root).

Default behaviour is to create a DRAFT (published=false) so the post lands
in Profile -> Admin -> Blog Posts for review. Pass --publish to go live.

Examples
--------
  # Draft a post (recommended; review in admin panel before going live)
  python tools/publish_blog_post.py \
      --title "Breaking Into Cloud Security in 2026" \
      --slug "breaking-into-cloud-security-2026" \
      --body-file .tmp/post_body.md \
      --tag "Career" \
      --linkedin-file .tmp/post_linkedin.txt

  # Publish immediately
  python tools/publish_blog_post.py --title ... --slug ... --body-file ... --publish

Schema (blog_posts): slug (unique), title, date_label, tag, body, published,
linkedin_text. See supabase/migrations/20260310_blog_posts.sql and the
linkedin_text migration.
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import date

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_env(path):
    """Minimal .env parser -> dict. Ignores blanks/comments, strips quotes."""
    env = {}
    if not os.path.exists(path):
        return env
    with open(path, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, val = line.partition("=")
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key:
                env[key] = val
    return env


def read_text(arg_inline, arg_file, what):
    """Return text from --x or --x-file. Exactly one must be provided for body."""
    if arg_file:
        if not os.path.exists(arg_file):
            sys.exit(f"ERROR: {what} file not found: {arg_file}")
        with open(arg_file, "r", encoding="utf-8") as fh:
            return fh.read().strip()
    if arg_inline is not None:
        return arg_inline.strip()
    return None


def valid_slug(slug):
    return bool(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug))


def main():
    ap = argparse.ArgumentParser(description="Publish/draft a blog post to InfoSecDeck.")
    ap.add_argument("--title", required=True)
    ap.add_argument("--slug", required=True, help="lowercase, hyphens only")
    ap.add_argument("--body", help="post body (Markdown); or use --body-file")
    ap.add_argument("--body-file", help="path to a file containing the body")
    ap.add_argument("--tag", default="Article", help="e.g. Career, News, Article")
    ap.add_argument("--date-label", help='display date, e.g. "June 8, 2026" (default: today)')
    ap.add_argument("--linkedin", help="matching LinkedIn post text; or --linkedin-file")
    ap.add_argument("--linkedin-file", help="path to a file with the LinkedIn text")
    ap.add_argument("--publish", action="store_true",
                    help="set published=true (go live now). Default: draft.")
    args = ap.parse_args()

    if not valid_slug(args.slug):
        sys.exit(f"ERROR: invalid slug '{args.slug}'. Use lowercase letters, "
                 f"numbers, and single hyphens (e.g. my-post-title).")

    body = read_text(args.body, args.body_file, "body")
    if not body:
        sys.exit("ERROR: a post body is required (--body or --body-file).")
    linkedin = read_text(args.linkedin, args.linkedin_file, "linkedin") or ""

    env = load_env(os.path.join(REPO_ROOT, ".env"))
    base = env.get("SUPABASE_URL") or os.environ.get("SUPABASE_URL")
    key = env.get("SUPABASE_SERVICE_KEY") or os.environ.get("SUPABASE_SERVICE_KEY")
    if not base or not key:
        sys.exit("ERROR: SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in .env "
                 "(or the environment).")

    date_label = args.date_label or date.today().strftime("%B %-d, %Y")

    row = {
        "title": args.title,
        "slug": args.slug,
        "date_label": date_label,
        "tag": args.tag,
        "body": body,
        "linkedin_text": linkedin,
        "published": bool(args.publish),
    }

    url = base.rstrip("/") + "/rest/v1/blog_posts"
    data = json.dumps(row).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("apikey", key)
    req.add_header("Authorization", "Bearer " + key)
    req.add_header("Content-Type", "application/json")
    req.add_header("Prefer", "return=representation")

    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "replace")
        if e.code == 409 or "duplicate" in detail.lower():
            sys.exit(f"ERROR: a post with slug '{args.slug}' already exists. "
                     f"Choose a different slug.\n{detail}")
        sys.exit(f"ERROR: Supabase returned HTTP {e.code}.\n{detail}")
    except urllib.error.URLError as e:
        sys.exit(f"ERROR: could not reach Supabase: {e.reason}")

    post = payload[0] if isinstance(payload, list) and payload else payload
    post_id = post.get("id", "?") if isinstance(post, dict) else "?"
    state = "PUBLISHED (live)" if args.publish else "DRAFT (not yet live)"
    print(f"OK: {state}")
    print(f"  id:    {post_id}")
    print(f"  slug:  {args.slug}")
    print(f"  title: {args.title}")
    if not args.publish:
        print("  Review at: infosecdeck.com -> Profile -> Admin -> Blog Posts")
    else:
        print(f"  Live at:   infosecdeck.com/#blog (slug: {args.slug})")


if __name__ == "__main__":
    main()
