import { createEffect, createMemo, createSignal } from "solid-js"
import {
  darkMode,
  dimming,
  blur,
  DEFAULT_VALUES,
  mainBackgroundColor,
  mainBackgroundImage,
  mainTextColor,
} from "~/stores/useSettings"
import {
  defaultColors,
  getAutomaticTextColor,
  getLuminance,
  resolveColorPreference,
} from "~/utils/appearanceColors"
import { createStoredSignal } from "~/utils/createStoredSignal"

type AppThemeOptions = { useCustomBackground?: boolean }

const useDarkMode = () => createStoredSignal(darkMode, DEFAULT_VALUES.darkMode)

export const useNewTabAppearance = (isDarkMode = useDarkMode()[0]) => {
  const [savedBackgroundColor, , colorReady] = createStoredSignal(
    mainBackgroundColor,
    DEFAULT_VALUES.mainBackgroundColor
  )
  const [savedTextColor, , textReady] = createStoredSignal(
    mainTextColor,
    DEFAULT_VALUES.mainTextColor
  )
  const [backgroundImage, setBackgroundImage, imageReady] = createStoredSignal(
    mainBackgroundImage,
    DEFAULT_VALUES.mainBackgroundImage
  )
  const [dim, , dimReady] = createStoredSignal(dimming, 0)
  const [radius, , blurReady] = createStoredSignal(blur, 0)
  const mode = () => (isDarkMode() ? "dark" : "light")
  const automaticBackgroundColor = () => defaultColors[mode()].background
  const backgroundColor = () =>
    resolveColorPreference(savedBackgroundColor(), mode(), "background") ||
    automaticBackgroundColor()
  const automaticTextColor = createMemo(() =>
    getAutomaticTextColor(
      mode(),
      backgroundImage() ? undefined : backgroundColor()
    )
  )
  const textMode = () =>
    getLuminance(automaticTextColor()) > 0.179 ? "dark" : "light"
  const textColor = () =>
    resolveColorPreference(savedTextColor(), textMode(), "text") ||
    automaticTextColor()

  return {
    ready: Promise.all([
      colorReady,
      textReady,
      dimReady,
      blurReady,
      imageReady,
    ]),
    dim,
    radius,
    isDarkMode,
    mode,
    textMode,
    backgroundColor,
    automaticBackgroundColor,
    textColor,
    automaticTextColor,
    backgroundImage,
    setBackgroundImage,
    savedBackgroundColor,
    savedTextColor,
  }
}

export const useAppTheme = (options: AppThemeOptions = {}) => {
  const [isDarkMode, , modeReady] = useDarkMode()
  const appearance =
    options.useCustomBackground === false
      ? undefined
      : useNewTabAppearance(isDarkMode)
  const root = document.documentElement

  // Keep the first paint intact until all appearance reads have settled.
  const [ready, setReady] = createSignal(false)
  void Promise.all([modeReady, appearance?.ready]).then(() => setReady(true))

  createEffect(() => {
    if (!ready()) return
    const dark = isDarkMode()
    root.classList.toggle("dark", dark)
    if (!appearance) {
      root.style.setProperty(
        "--app-background-color",
        dark
          ? defaultColors.dark.background
          : "color-mix(in srgb, var(--primary) 8%, var(--background))"
      )
      return
    }
    const theme = {
      dark,
      background: appearance.backgroundColor(),
      text: appearance.textColor(),
      contrast: appearance.automaticTextColor(),
      blur: appearance.radius() + "px",
      dim: String(1 - appearance.dim() / 100),
    }
    root.style.setProperty("--app-background-color", theme.background)
    root.style.setProperty("--app-text-color", theme.text)
    root.style.setProperty("--app-contrast-color", theme.contrast)
    root.style.setProperty("--wallpaper-blur", theme.blur)
    root.style.setProperty("--wallpaper-dim", theme.dim)
    try {
      localStorage.setItem("newtab-theme", JSON.stringify(theme))
    } catch {
      // This is only a first-paint cache. Extension storage is authoritative.
    }
  })

  // Avoid copying a large data URL on each slider step.
  createEffect(() => {
    if (!ready() || !appearance) return
    const image = appearance.backgroundImage()
    root.style.setProperty(
      "--app-background-image",
      image ? "url(" + JSON.stringify(image) + ")" : "none"
    )
    try {
      if (image) localStorage.setItem("newtab-wallpaper", image)
      else localStorage.removeItem("newtab-wallpaper")
    } catch {
      // Don't leave the previous image behind if the replacement exceeds quota.
      try {
        localStorage.removeItem("newtab-wallpaper")
      } catch {}
    }
  })
}
