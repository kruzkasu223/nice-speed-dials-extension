#!/usr/bin/env bash
# Install the same local tools as the reference render. Does not change the app.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $(uname -sm) == 'Linux x86_64' ]] || { echo 'Use the upstream platform setup in composition/README.md' >&2; exit 1; }
for tool in curl sha256sum tar unzip clang glslc node ffmpeg ffprobe magick zip; do
  command -v "$tool" >/dev/null || { echo "Missing $tool" >&2; exit 1; }
done
mkdir -p .work
source composition/env.sh
revision=a4ad8321fb685638162e38f2cd6b572f6c2b6d7e
get_archive() {
  local file=$1 sha=$2 url=$3
  if [[ ! -s "$file" ]]; then
    curl -fsSL --proto '=https' --proto-redir '=https' --retry 3 "$url" -o "$file.part"
    printf '%s  %s\n' "$sha" "$file.part" | sha256sum --check -
    mv "$file.part" "$file"
  else
    printf '%s  %s\n' "$sha" "$file" | sha256sum --check -
  fi
}
get_archive .work/studio.tar.gz 715b43563bdb997cebe6dfa1d07632919d418b90fa00fc842655b58e6a6aac3a \
  "https://codeload.github.com/anomalyco/bloodshot/tar.gz/$revision"
get_archive .work/wgpu.zip 95a4d90c071005a98d03eab348beaa6b07e16eb00d1dcdb9f8348f75eb97ec5a \
  "https://github.com/gfx-rs/wgpu-native/releases/download/v29.0.1.1/wgpu-linux-x86_64-release.zip"
if [[ ! -x .work/studio/scripts/bloodshot ]]; then
  mkdir -p .work/studio
  tar -xzf .work/studio.tar.gz --strip-components=1 -C .work/studio
fi
if [[ ! -s .work/wgpu/lib/libwgpu_native.a || ! -s .work/wgpu/include/webgpu/webgpu.h ]]; then
  unzip -qo .work/wgpu.zip -d .work/wgpu
fi
cd .work/studio
[[ $(<scripts/BLOOD_SHA) == c28f09053cb2fdabfd3bd6ee6aa8222ad3614309 ]] || { echo 'Unexpected Blood compiler pin' >&2; exit 1; }
./scripts/bloodshot setup
