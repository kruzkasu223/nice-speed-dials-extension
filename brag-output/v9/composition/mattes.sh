#!/usr/bin/env bash
# Bake unpremultiplied, transparent PNGs from the same Chrome crops used for the grid.
set -euo pipefail
cd "$(dirname "$0")/.."
source composition/env.sh
mkdir -p .work/round
cd .work/studio
./target/fluorine --set take=7 --transparent --size 272x272 --scale 2 --stills ../round \
   --at f0,f60,f120,f180,f240,f300,f360,f420,f480,f540,f600,f660 --shutter-samples 1
for i in {0..11}; do
   plate=../round/f$((60*i)).png
   test "$(magick identify -format '%[fx:p{0,0}.a==0&&p{136,136}.a==1]' "$plate")" = 1
   cp "$plate" "../../composition/assets/round-$i.png"
done
./target/fluorine --set take=6 --set uhd=1 --transparent --still ../round/pair.png --shutter-samples 1
cp ../round/pair.png ../../composition/assets/pair.png
