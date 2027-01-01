#!/usr/bin/env bash
# Capture only the top 150 px of a private, headless Chromium window. Linux only.
set -euo pipefail
umask 077
ulimit -c 0
cd "$(dirname "$0")/.."
source composition/env.sh
for bin in sway grim magick node; do command -v "$bin" >/dev/null; done
mkdir -p .work
session=$(mktemp -d "$PWD/.work/t.XXXXXX")
cleanup(){
  if [[ -n ${swaypid:-} ]]; then
    kill "$swaypid" 2>/dev/null || true
    wait "$swaypid" 2>/dev/null || true
  fi
  rm -rf -- "$session"
}
trap cleanup EXIT
if (( ${#session} > 80 )); then
  echo 'The workspace path is too long for a Sway socket. Run the capture from a shorter workspace path.' >&2
  exit 1
fi
unset DISPLAY SWAYSOCK WAYLAND_DISPLAY
export TAB_SESSION="$session" XDG_RUNTIME_DIR="$session" GTK_THEME=Adwaita:dark
export WLR_BACKENDS=headless WLR_RENDERER=pixman WLR_LIBINPUT_NO_DEVICES=1 XDG_CURRENT_DESKTOP=sway
printf '%s\n' 'output HEADLESS-1 mode 4140x2100' 'xwayland disable' 'default_border none' 'seat * hide_cursor 1' 'focus_follows_mouse no' > "$session/sway.conf"
sway -c "$session/sway.conf" >"$session/sway.log" 2>&1 & swaypid=$!
for ((i=0;i<60;i++)); do
  for socket in "$session"/wayland-*; do
    if [[ -S "$socket" ]]; then export WAYLAND_DISPLAY="${socket##*/}"; break 2; fi
  done
  kill -0 "$swaypid" 2>/dev/null || break
  sleep 0.1
done
[[ -n ${WAYLAND_DISPLAY:-} ]] || { cat "$session/sway.log" >&2; exit 1; }
node composition/capture-tabs.cjs
magick "$session/header.png" -crop 4096x126+22+20 +repage -strip "PNG24:$session/native.png"
node composition/tab-colors.cjs "$session/native.png" "$session/chrome-tabs.png"
test "$(magick identify -format '%wx%h' "$session/chrome-tabs.png")" = 4096x126
dest=${CAPTURE_DIR:-composition/assets}
mkdir -p "$dest"
install -m 644 "$session/chrome-tabs.png" "$dest/chrome-tabs.png"
