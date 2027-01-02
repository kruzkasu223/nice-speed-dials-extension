#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source composition/env.sh
dst=".work/studio/src/examples/flagship"
if [[ -d "composition/$1" ]]; then
  mkdir -p "$dst/$1"
  cp "composition/$1/"*.blood "$dst/$1/"
else
  cp "composition/$1.blood" "$dst/"
fi
cd .work/studio
./scripts/bloodshot build "$1"
