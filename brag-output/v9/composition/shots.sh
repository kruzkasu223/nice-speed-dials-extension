#!/usr/bin/env bash
# The physical key takes frames 480–839. Its matching title starts at 14s.
# Resume interrupted renders in two-second blocks. Use FRESH=1 to discard the cache.
set -euo pipefail
cd "$(dirname "$0")/.."
source composition/env.sh
dst=../parts
if [[ ${UHD:-0} == 1 ]]; then dst=../uhd; fi
declare -A duration
while read -r start length; do
  duration["$start"]=$length
  starts+=("$start")
done < <(node -e "for(const c of require('./composition/chapters.json'))console.log(c.id==='B'?14:c.at,c.id==='B'?2:c.seconds)")
if [[ $# == 0 ]]; then set -- "${starts[@]}"; fi
cd .work/studio
mkdir -p "$dst"
compiler=${FILM:-./target/fluorine}
key="$(sha256sum "$compiler" ../../composition/assets/* ../../composition/icons/* ../../composition/fonts/*ttf | sha256sum | cut -c 1-16)"
if [[ -n ${FILM:-} && -s "$compiler.cache" ]];then key=$(cat "$compiler.cache"); fi
bucket="$dst/segments/$key"
mkdir -p "$bucket"
if [[ ! -s "$bucket/film" ]]; then cp "$compiler" "$bucket/film"; fi
frames(){ ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$1" || true; }
for shot in "$@"; do
  [[ $shot =~ ^[0-9]+$ && -n ${duration[$shot]:-} ]] || { echo "Unknown shot $shot" >&2; exit 1; }
  first=$((shot*60))
  stop=$((first+duration[$shot]*60))
  # The wide blur kernel over the settings panel is expensive at native 4K.
  # Use exact quarter-second groups if the renderer has to resume a costly block.
  stride=120
  if [[ ${UHD:-0} == 1 && ( "$shot" == 54 || "$shot" == 16 || "$shot" == 24 || "$shot" == 32 || "$shot" == 72 ) ]]; then stride=30;fi
  : > "$bucket/$shot.ffconcat"
  for ((n=first; n<stop; n+=stride)); do
    if [[ ${UHD:-0} == 1 && "$shot" == 46 && "$n" -ge 3120 ]]; then stride=15;fi
    if ((n+stride>stop)); then stride=$((stop-n));fi
    path="$bucket/$shot-$stride-$n.mp4"
    if [[ ${FRESH:-0} == 1 || ! -s "$path" ]] || [[ $(frames "$path") != "$stride" ]]; then
      "$bucket/film" --set uhd="${UHD:-0}" --no-audio --from "f$n" --to "f$((n+stride))" \
        --shutter-samples auto --crf 14 --render "$path" >"$path.log" 2>&1 || { tail -10 "$path.log"; exit 1; }
      test "$(frames "$path")" = "$stride"
      tail -1 "$path.log"
    fi
    printf "file '%s-$stride-%s.mp4'\n" "$shot" "$n" >>"$bucket/$shot.ffconcat"
  done
  ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$bucket/$shot.ffconcat" -c copy "$bucket/$shot.mp4"
  test "$(frames "$bucket/$shot.mp4")" = "$((stop-first))"
  mv "$bucket/$shot.mp4" "$dst/$shot.mp4"
  cat "$bucket/$shot-"*mp4.log > "$dst/$shot.log"
  echo "$dst/$shot.mp4"
done
