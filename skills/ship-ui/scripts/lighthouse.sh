#!/usr/bin/env bash
# Runs Lighthouse against a URL and prints the category scores. Needs Node, and network for the first npx download.
# usage: bash lighthouse.sh <url> [out-dir]
set -euo pipefail
url="${1:?usage: lighthouse.sh <url> [out-dir]}"
out="${2:-./ship-out}"
mkdir -p "$out"
npx --yes lighthouse "$url" --quiet --output=json --output-path="$out/lighthouse.json" \
  --only-categories=performance,accessibility,best-practices,seo \
  --chrome-flags="--headless=new --no-sandbox" >/dev/null
node -e '
const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
for (const [k, v] of Object.entries(r.categories)) console.log(k.padEnd(16), Math.round(v.score * 100));
const bad = Object.values(r.audits).filter((a) => a.score !== null && a.score < 0.9 && !["informative", "notApplicable", "manual"].includes(a.scoreDisplayMode)).slice(0, 8);
if (bad.length) console.log("\nfailing audits");
for (const a of bad) console.log("-", a.id, "(" + Math.round(a.score * 100) + ")");
' "$out/lighthouse.json"
