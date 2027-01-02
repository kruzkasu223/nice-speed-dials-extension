# Source from brag-output/v9
export V9_ROOT="$PWD"
export WGPU_HOME="$PWD/.work/wgpu"
export MISE_DATA_DIR="${MISE_DATA_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/mise}"
export XDG_DATA_HOME="$PWD/.work/share"
export XDG_CACHE_HOME="$PWD/.work/cache"
export BLOOD_CACHE_DIR="${BLOOD_CACHE_DIR:-$HOME/.cache/blood-nsd-v9}"
export PATH="$PWD/.work/bin:$PATH"
export NODE_PATH="${NODE_PATH:-/usr/lib/node_modules/@playwright/cli/node_modules}"
export GIT_OPTIONAL_LOCKS=0
mkdir -p -m700 "$BLOOD_CACHE_DIR"
export CHROMIUM_PATH="${CHROMIUM_PATH:-$HOME/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome}"
# A laptop with two GPUs can otherwise pick the integrated adapter.
if [[ -z ${VK_DRIVER_FILES:-} && -f /usr/share/vulkan/icd.d/nvidia_icd.json && -c /dev/nvidia0 ]]; then
  export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
fi
