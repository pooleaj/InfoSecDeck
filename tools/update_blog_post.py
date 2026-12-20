#!/usr/bin/env python3
"""
Update the body (and optionally the title) of an existing InfoSecDeck blog post.

Stdlib only. Reads SUPABASE_URL and SUPABASE_SERVICE_KEY from .env, like publish_blog_post.py.
Never changes the slug or the published flag, so links and visibility stay as they are.

  python3 tools/update_blog_post.py --slug my-post --body-file path/to/revised.html
  python3 tools/update_blog_post.py --slug my-post --body-file revised.html --title "New title"
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_env(path):
    env = {}
    if not os.path.exists(path):
        return env
    with open(path, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, val = line.partition("=")
            env[key.strip()] = val.strip().strip('"').strip("'")
    return env


def main():
    ap = argparse.ArgumentParser(description="Update an existing blog post's body/title.")
    ap.add_argument("--slug", required=True)
    ap.add_argument("--body-file", required=True)
    ap.add_argument("--title")
    args = ap.parse_args()

    with open(args.body_file, "r", encoding="utf-8") as fh:
        body = fh.read().strip()
    if not body:
        sys.exit("ERROR: body file is empty.")

    env = load_env(os.path.join(REPO_ROOT, ".env"))
    base = env.get("SUPABASE_URL") or os.environ.get("SUPABASE_URL")
    key = env.get("SUPABASE_SERVICE_KEY") or os.environ.get("SUPABASE_SERVICE_KEY")
    if not base or not key:
        sys.exit("ERROR: SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in .env.")

    row = {"body": body}
    if args.title:
        row["title"] = args.title

    url = base.rstrip("/") + "/rest/v1/blog_posts?slug=eq." + urllib.parse.quote(args.slug, safe="")
    req = urllib.request.Request(url, data=json.dumps(row).encode("utf-8"), method="PATCH")
    req.add_header("apikey", key)
    req.add_header("Authorization", "Bearer " + key)
    req.add_header("Content-Type", "application/json")
    req.add_header("Prefer", "return=representation")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        sys.exit("ERROR: Supabase returned HTTP %s.\n%s" % (e.code, e.read().decode("utf-8", "replace")))
    except urllib.error.URLError as e:
        sys.exit("ERROR: could not reach Supabase: %s" % e.reason)

    if not payload:
        sys.exit("ERROR: no post with slug '%s' was updated." % args.slug)
    post = payload[0]
    print("OK: updated '%s' (published=%s, %d chars)" % (post["slug"], post.get("published"), len(post.get("body", ""))))


if __name__ == "__main__":
    main()
