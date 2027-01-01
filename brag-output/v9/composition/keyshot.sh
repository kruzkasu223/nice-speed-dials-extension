#!/usr/bin/env bash
# Render in one-second blocks, so long path-tracing jobs resume at a known frame.
set -euo pipefail
cd "$(dirname "$0")/.."
source composition/env.sh
cd .work/studio
export BLOODSHOT_TRACE="${BLOODSHOT_TRACE:-vulkan}" BLOODSHOT_SPP="${BLOODSHOT_SPP:-32}"
dst=../parts
size=1920x1080
if [[ ${UHD:-0} == 1 ]]; then dst=../uhd; size=3840x2160; fi
mkdir -p "$dst"
if [[ $# == 0 ]]; then set -- 0 1 2 3 4 5 join; fi
for part in "$@"; do
  case "$part" in
    cover) BLOODSHOT_SPP=72 ./target/keylight --still ../cover.png --at f323 --size 2880x1620
       magick ../cover.png -alpha off -sampling-factor 4:4:4 -quality 97 -strip ../../composition/assets/keylight.jpg ;;
    0|1|2|3|4|5)
      first=$((part*60))
      if [[ ${UHD:-0} == 1 ]]; then
        # Avoid black frames on the Linux UHD video readback path. The 3D still
        # renderer traces the same shutter and supports frame-accurate resume.
        frames="$dst/trace"
        mkdir -p "$frames"
        range="$(printf 'f%s,' $(seq "$first" "$((first+59))"))"
        ./target/keylight --size "$size" --stills "$frames" --at "${range%,}" --resume --shutter-samples 1 > "$dst/key-$part.log" 2>&1 || { tail -12 "$dst/key-$part.log"; exit 1; }
        ffmpeg -v error -y -framerate 60 -start_number "$first" -i "$frames/f%d.png" -frames:v 60 \
          -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' -color_range tv -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
          -c:v libx264 -crf 14 -preset medium -video_track_timescale 15360 "$dst/key-$part.mp4"
      else
        ./target/keylight --size "$size" --render "$dst/key-$part.mp4" --from "f$first" --to "f$((first+60))" --crf 14 --fps 60 > "$dst/key-$part.log" 2>&1 || { tail -12 "$dst/key-$part.log"; exit 1; }
      fi
      test "$(ffprobe -loglevel error -show_entries stream=nb_frames -of csv=p=0 "$dst/key-$part.mp4")" = 60
      test "$(wc -c <"$dst/key-$part.mp4")" -gt 200000
      tail -1 "$dst/key-$part.log" ;;
    join)
      printf "file 'key-%s.mp4'\n" 0 1 2 3 4 5 > "$dst/key.ffconcat"
      ffmpeg -v error -y -f concat -safe 0 -i "$dst/key.ffconcat" -c copy "$dst/keylight.mp4" ;;
    *) exit 1 ;;
  esac
done
