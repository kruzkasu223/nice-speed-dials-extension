#!/usr/bin/env bash
# Restore the approved 4K master, or explicitly render it from the project.
set -euo pipefail

usage() {
  printf '%s\n' \
    'Usage: composition/video.sh [--render]' \
    '  No options   Restore the verified master from ~/Videos/v9/ or NSD_4K_MASTER.' \
    '  --render     Rebuild the 4K video and audio with Bloodshot, then run QA.'
}
if (( $# > 1 )); then usage >&2; exit 2; fi
case ${1:-} in
  -h|--help) usage; exit 0 ;;
  ''|--render) ;;
  *) usage >&2; exit 2 ;;
esac

film=nice-speed-dials-v9-4k.mp4
source_file=${NSD_4K_MASTER:-"$HOME/Videos/v9/$film"}
# Resolve caller-relative paths before changing to the v9 directory.
if [[ $source_file != /* ]]; then source_file="$PWD/$source_file"; fi
cd "$(dirname "$0")/.."

if [[ ${1:-} == --render ]]; then
  # The committed captures already include the dial mattes and key artwork.
  # This path needs neither a previous export nor a running browser.
  export UHD=1
  composition/setup.sh
  composition/build.sh keylight
  composition/keyshot.sh
  composition/build.sh fluorine
  composition/audio.sh
  composition/shots.sh
  node composition/finish.cjs master
  composition/qa.sh "$film"
  exit 0
fi

expected=$(awk -v name="$film" 'NF==2 && $2==name && length($1)==64 {print $1}' composition/verification.md)
if [[ ! $expected =~ ^[a-f0-9]{64}$ ]]; then
  echo "Missing or ambiguous approved checksum for $film" >&2
  exit 1
fi
matches() {
  local digest
  digest=$(sha256sum -- "$1") || return 1
  [[ ${digest%% *} == "$expected" ]]
}
if [[ -e $film || -L $film ]]; then
  if [[ -f $film ]] && matches "$film"; then
    echo "Already verified: $PWD/$film"
    exit 0
  fi
  echo "An unverified $film already exists. Move it aside before restoring." >&2
  exit 1
fi
if [[ ! -f $source_file ]]; then
  printf 'No saved master at %s\nSet NSD_4K_MASTER to a file or run %s/composition/video.sh --render.\n' "$source_file" "$PWD" >&2
  exit 1
fi

# A local copy keeps the saved master independent of edits in this folder.
tmp=$(mktemp --suffix=.mp4 .restore-XXXXXXXX)
trap 'rm -f -- "$tmp"' EXIT
cp --reflink=auto -- "$source_file" "$tmp"
if ! matches "$tmp"; then
  echo 'Checksum mismatch. The saved file does not match the approved 4K master.' >&2
  exit 1
fi
chmod 644 "$tmp"
mv -Tn -- "$tmp" "$film"
if [[ -e $tmp ]]; then echo "Refusing to overwrite $film" >&2; exit 1; fi
echo "Restored and verified: $PWD/$film"
