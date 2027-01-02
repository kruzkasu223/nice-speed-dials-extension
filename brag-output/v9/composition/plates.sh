#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source composition/env.sh
mkdir -p images/alternates .work/plates
cd .work/studio
./target/fluorine --size 1280x800 --scale 2 --stills ../plates --at f30,f90,f150,f210,f270,f330,f390,f450,f510 --shutter-samples 1
./target/fluorine --size 1280x600 --scale 2 --still ../plates/listing.png --shutter-samples 1
./target/fluorine --size 1280x600 --scale 2 --at f510 --still ../plates/home.png --shutter-samples 1
./target/fluorine --size 440x280 --scale 2 --still ../plates/small.png
./target/fluorine --size 1400x560 --scale 2 --still ../plates/wide.png
./target/fluorine --size 1600x400 --scale 2 --still ../plates/coffee.png
./target/fluorine --set take=9 --set uhd=1 --still ../plates/poster.png --shutter-samples 1
cd ../..
names=(01-new-tab 02-save-links 03-organize-folders 04-customize-layout 05-browser-bookmarks alternates/03-folder-icons alternates/04-themes listing-promo home-folder)
for j in "${!names[@]}"; do
  magick ".work/plates/f$((30+60*j)).png" -alpha off -strip "PNG24:images/${names[$j]}-1280x800.png"
done
magick .work/plates/listing.png -alpha off -strip PNG24:images/listing-promo-1280x600.png
magick .work/plates/home.png -alpha off -strip PNG24:images/home-folder-1280x600.png
magick .work/plates/small.png -alpha off -strip PNG24:images/small-promo-440x280.png
magick .work/plates/wide.png -alpha off -strip PNG24:images/marquee-promo-1400x560.png
magick .work/plates/coffee.png -alpha off -strip -sampling-factor 4:4:4 -quality 96 images/buy-me-a-coffee-cover-1600x400.jpg
magick composition/assets/logo.png -resize 96x96 -gravity center -background none -extent 128x128 PNG32:images/store-icon-128x128.png
magick .work/plates/poster.png -alpha off -strip -sampling-factor 4:4:4 -quality 95 images/trailer-poster-3840x2160.jpg
