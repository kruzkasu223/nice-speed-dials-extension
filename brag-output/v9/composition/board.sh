#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source composition/env.sh
ffmpeg -nostdin -v error -y -ss 6.1 -i demos/i-reviews.mp4 -frames:v 1 -vf "scale=832:468:flags=lanczos" -q:v 2 demos/stills/I2.jpg
cd .work/studio
./target/fluorine --set take=8 --size 2160x2106 --scale 2 --still ../board.png --shutter-samples 1
magick ../board.png -alpha off -sampling-factor 4:4:4 -quality 94 -strip ../../demos/contact-sheet.jpg
