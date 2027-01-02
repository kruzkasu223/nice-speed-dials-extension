#!/usr/bin/env bash
# Validate the actual decoded pictures and AAC. Cache only results for the same file.
set -euo pipefail
cd "$(dirname "$0")/.."
check=0
if [[ $# == 0 ]]; then
  for file in nice-speed-dials-v9-{4k,preview}.mp4; do
    if [[ -s $file ]]; then set -- "$@" "$file"; fi
  done
  if [[ $# == 0 ]]; then
    echo 'No videos to check. Restore or render one with composition/video.sh.' >&2
    exit 1
  fi
  check=1
fi
if [[ ! -x .work/studio/scripts/bloodshot && ! -x .work/studio/target/.bin/qa ]]; then
  echo 'Run composition/setup.sh to install Bloodshot, or node composition/verify.cjs to verify an approved copy.' >&2
  exit 1
fi
source composition/env.sh
mkdir -p .work/final
for file in "$@"; do
  name="$(basename "$file" .mp4)"
  dest="$V9_ROOT/.work/final/$name.json"
  hash=$(sha256sum "$file" | cut -d' ' -f1)
  if [[ ${FRESH:-0} != 1 && -s "$dest" && -s "$dest.sha256" && $(cat "$dest.sha256") == "$hash" ]] && node -e 'process.exit(require(process.argv[1]).passed?0:1)' "$dest"; then continue; fi
  echo "Checking $file"
  video="$(realpath "$file")"
  status=0
  if [[ -x .work/studio/target/.bin/qa ]]; then
    .work/studio/target/.bin/qa --video "$video" --check-audio --strict-small-patch --json > "$dest.tmp" || status=$?
  else
    (cd .work/studio && ./scripts/bloodshot qa --video "$video" --check-audio --strict-small-patch --json) > "$dest.tmp" || status=$?
  fi
  if [[ $status != 0 ]] || ! node -e 'process.exit(JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8")).passed?0:1)' "$dest.tmp"; then
    echo "Check $dest.tmp" >&2
    exit 1
  fi
  mv "$dest.tmp" "$dest"
  echo "$hash" > "$dest.sha256"
done
if [[ $check == 1 ]]; then node composition/verify.cjs;fi
