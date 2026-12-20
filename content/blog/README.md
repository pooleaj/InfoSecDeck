# Blog drafts

Weekly blog posts are drafted here for the owner to review. Each folder holds `body.html`, `linkedin.txt`
and `meta.json`. Nothing in this folder is live. To publish a post:

    python3 tools/publish_blog_post.py --title "<title>" --slug <slug> --tag "<tag>" --date-label "<date>" \
      --body-file content/blog/<folder>/body.html --linkedin-file content/blog/<folder>/linkedin.txt

That creates an unpublished draft in Supabase. Review it in Profile → Admin → Blog Posts and publish it there.
See `docs/weekly-research-agent.md` ("Weekly blog draft") for the writing rules.
