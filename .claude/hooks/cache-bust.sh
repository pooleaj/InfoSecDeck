#!/usr/bin/env bash
# cache-bust — PostToolUse(Edit|Write) hook for InfoSecDeck.
#
# When a versioned asset (css/styles.css, js/app.js, js/auth.js) is edited,
# increment the ?v=N cache-busting param on its <link>/<script> in index.html
# so browsers don't serve a stale file. Vercel serves /css/* and /js/* as
# `immutable`, so a stale ?v means users keep the old asset. See CLAUDE.md.
#
# Reads the tool-call JSON from stdin; exits 0 silently for any other file.

payload="$(cat)"
if command -v jq >/dev/null 2>&1; then
  file_path="$(printf '%s' "$payload" | jq -r '.tool_input.file_path // empty' 2>/dev/null)"
else
  file_path="$(printf '%s' "$payload" \
    | grep -o '"file_path"[[:space:]]*:[[:space:]]*"[^"]*"' \
    | head -1 | sed 's/.*:[[:space:]]*"//; s/"$//')"
fi
[ -n "$file_path" ] || exit 0

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
html="$root/index.html"
[ -f "$html" ] || exit 0

# Map the edited asset to the token that carries its ?v=N in index.html.
case "$file_path" in
  */css/styles.css|css/styles.css) asset="styles.css" ;;
  */js/app.js|js/app.js)           asset="app.js"     ;;
  */js/auth.js|js/auth.js)         asset="auth.js"    ;;
  *) exit 0 ;;
esac

# Escape the dot so the regex can't match across an unexpected character.
asset_re="${asset//./\\.}"

current="$(grep -oE "${asset_re}\?v=[0-9]+" "$html" | head -1 | grep -oE '[0-9]+$')"
[ -n "$current" ] || exit 0
next="$((current + 1))"

# GNU sed needs `-i`; BSD/macOS sed needs `-i ''`.
if sed --version >/dev/null 2>&1; then
  sed -i    "s/${asset_re}?v=${current}/${asset}?v=${next}/g" "$html"
else
  sed -i '' "s/${asset_re}?v=${current}/${asset}?v=${next}/g" "$html"
fi

echo "cache-bust: ${asset}?v=${current} → ${asset}?v=${next} in index.html"
exit 0
