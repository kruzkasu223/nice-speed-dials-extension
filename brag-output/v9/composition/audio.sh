#!/usr/bin/env bash
# Dress the original, melodic Sound take. Keep the review break and the clean final downbeat.
set -euo pipefail
cd "$(dirname "$0")/.."
source composition/env.sh
# Ease off the extra gain as the percussion and pads enter. The sparse opening
# remains audible on laptop speakers without driving the high point into the limiter.
level="0.7+4.6*clip((8-t)/1.1,0,1)+2.7*clip((16-t)/1.0,0,1)+1.30*clip((48-t)/2.0,0,1)+1.9*clip((t-64)/2,0,1)*clip((72-t)/2,0,1)"
eq="highpass=f=28:p=2,equalizer=f=217:t=q:w=0.84:g=1.05,equalizer=f=3420:t=q:w=1.05:g=-1.28"
ffmpeg -nostdin -v error -y -i composition/audio/score.flac \
  -af "$eq,volume='pow(10,($level)/20)':eval=frame,alimiter=limit=0.655:attack=4:release=108:level=false:latency=true,afade=t=in:st=0.019:d=0.028:curve=hsin,afade=t=out:st=83.25:d=4.47:curve=hsin" \
  -c:a pcm_s16le -ar 48000 -ac 2 .work/score.wav
cd .work/studio
./target/fluorine --lint
./target/fluorine --audio-out ../mix.wav
