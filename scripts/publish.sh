#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
repo=RealityRoham/PocketMonitor
test "$(gh api user --jq .login)" = RealityRoham
test "$(git branch --show-current)" = main
test -z "$(git status --porcelain)"
if git log -p --all | grep -Ea 'gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|-----BEGIN [A-Z ]*PRIVATE KEY-----' > /dev/null; then
 echo "Sensitive material detected. Review history before publishing."
 exit 1
fi
gh repo create "$repo" --public --description "Bilingual PocketMine-MP server monitor for Windows · live telemetry, plugin timings and file recovery" --source . --remote origin
gh api -X PUT "repos/$repo/topics" --input - <<'JSON'
{"names":["pocketmine-mp","minecraft-bedrock","server-monitoring","performance-profiler","php","server-management","open-source","minecraft-tools","desktop-app","server-performance","monitoring","profiling","developer-tools","electron"]}
JSON
git push -u origin main
gh api --method POST "repos/$repo/pages" -f build_type=workflow
gh workflow run pages.yml --repo "$repo"
gh repo view "$repo" --json url
