import { createEffect, createMemo } from "solid-js"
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

const useDarkMode = () =>
  createStoredSignal(darkMode, DEFAULT_VALUES.darkMode)[0]

export const useNewTabAppearance = (isDarkMode = useDarkMode()) => {
  const [savedBackgroundColor] = createStoredSignal(
    mainBackgroundColor,
    DEFAULT_VALUES.mainBackgroundColor
  )
  const [savedTextColor] = createStoredSignal(
    mainTextColor,
    DEFAULT_VALUES.mainTextColor
  )
  const [backgroundImage, setBackgroundImage] = createStoredSignal(
    mainBackgroundImage,
    DEFAULT_VALUES.mainBackgroundImage
  )
  const [dim] = createStoredSignal(dimming, 0)
  const [radius] = createStoredSignal(blur, 0)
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
  const isDarkMode = useDarkMode()
  const appearance =
    options.useCustomBackground === false
      ? undefined
      : useNewTabAppearance(isDarkMode)
  const root = document.documentElement

  createEffect(() => {
    root.classList.toggle("dark", isDarkMode())
  })

  createEffect(() => {
    const image = appearance?.backgroundImage()
    root.style.setProperty(
      "--app-background-color",
      image
        ? "transparent"
        : (appearance?.backgroundColor() ??
            (isDarkMode()
              ? defaultColors.dark.background
              : "color-mix(in srgb, var(--primary) 8%, var(--background))"))
    )
    root.style.setProperty(
      "--app-background-image",
      image ? `url(${image})` : "none"
    )
    root.style.setProperty(
      "--wallpaper-blur",
      (appearance?.radius() ?? 0) + "px"
    )
    root.style.setProperty(
      "--wallpaper-dim",
      String(1 - (appearance?.dim() ?? 0) / 100)
    )
    root.style.setProperty("--app-background-size", image ? "cover" : "auto")
    root.style.setProperty(
      "--app-background-position",
      image ? "center" : "auto"
    )

    if (appearance) {
      root.style.setProperty("--app-text-color", appearance.textColor())
      root.style.setProperty(
        "--app-contrast-color",
        appearance.automaticTextColor()
      )
    }
  })
}
