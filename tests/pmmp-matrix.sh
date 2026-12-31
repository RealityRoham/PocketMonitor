#!/usr/bin/env bash
# Optional full replay or a space-separated list of releases, using a local PMMP PHP runtime.
set -euo pipefail
cd "$(dirname "$0")/.."
php_bin="$(realpath "${PM_PHP:-$(command -v php)}")"
test -x "$php_bin"
test -f build/PocketMonitorAgent.phar
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
cache="${PM_CACHE:-$temp}"
mkdir -p "$cache"
cache="$(realpath "$cache")"
if (($# == 0)); then
  mapfile -t versions < <(awk '{sub(/\.phar$/, "", $2); print $2}' tests/pmmp5.sha256)
else
  versions=("$@")
fi
for v in "${versions[@]}"; do
  [[ "$v" =~ ^5\.[0-9]+\.[0-9]+$ ]]
  filename="$v.phar"
  digest="$(awk -v file="$filename" '$2==file { print $1 }' tests/pmmp5.sha256)"
  [[ "$digest" =~ ^[0-9a-f]{64}$ ]] || { echo "Unpinned archive: $v" >&2; exit 1; }
  if [[ ! -f "$cache/$filename" ]]; then
    curl -fsSL --retry 2 "https://github.com/pmmp/PocketMine-MP/releases/download/$v/PocketMine-MP.phar" -o "$temp/download"
    echo "$digest  $temp/download" | sha256sum --check --status
    mv "$temp/download" "$cache/$filename"
  fi
  echo "$digest  $cache/$filename" | sha256sum --check --status
  index="$(awk -v file="$filename" '$2==file { print NR }' tests/pmmp5.sha256)"
  PM_LEGACY="${PM_LEGACY:-$((index % 2))}" node tests/compatibility.js "$php_bin" "$cache/$filename" "$v"
done
