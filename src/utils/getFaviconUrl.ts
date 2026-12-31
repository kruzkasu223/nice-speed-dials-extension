import { browser } from "wxt/browser"

export const getFaviconUrl = (url?: string) => {
  if (!url) return ""
  // https://bugzilla.mozilla.org/show_bug.cgi?id=1315616
  try {
    if (import.meta.env.BROWSER === "firefox") return getFaviconUrlExternal(url)
    return `chrome-extension://${
      browser.runtime.id
    }/_favicon/?pageUrl=${encodeURIComponent(url)}&size=64`
  } catch {
    return ""
  }
}

const getFaviconUrlExternal = (url: string) => {
  return `https://ico.faviconkit.net/favicon/${new URL(url).host}`
}

// Chromium serves a successful PNG of its generic globe for uncached sites.
// Compare a tiny sample with one local reference, never a web request.
let globe: Promise<Uint8ClampedArray | undefined> | undefined
let sample: CanvasRenderingContext2D | null | undefined

function pixels(image: HTMLImageElement) {
  if (sample === undefined) {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = 8
    sample = canvas.getContext("2d", { willReadFrequently: true })
  }
  if (!sample) return
  sample.clearRect(0, 0, 8, 8)
  sample.drawImage(image, 0, 0, 8, 8)
  return sample.getImageData(0, 0, 8, 8).data
}

export async function isGenericFavicon(image: HTMLImageElement) {
  if (import.meta.env.BROWSER === "firefox" || image.naturalWidth !== 64)
    return false
  try {
    globe ??= (async () => {
      const reference = new Image()
      reference.src = getFaviconUrl("https://nice-speed-dials.invalid/")
      await reference.decode()
      return pixels(reference)
    })()
    const standard = await globe
    if (!standard || !image.isConnected) return false
    return pixels(image)?.every((value, i) => value === standard[i]) ?? false
  } catch {
    return false
  }
}
