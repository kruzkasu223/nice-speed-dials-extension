export type ColorMode = "light" | "dark"
export type ColorPreset = { name: keyof typeof palettes; color: string }
export type ColorPreference = string | { preset: ColorPreset["name"] }
type ColorKind = "background" | "text"

// The dark pair comes from kruz.me. The light pair uses the same rose tones.
export const defaultColors = {
  light: { background: "#F8E9ED", text: "#4A2C36" },
  dark: { background: "#2C2124", text: "#EFCDD6" },
}

type Palette = [
  lightBackground: string,
  darkBackground: string,
  lightText: string,
  darkText: string,
]

const palettes = {
  Original: [
    defaultColors.light.background,
    defaultColors.dark.background,
    defaultColors.light.text,
    defaultColors.dark.text,
  ],
  // Chromium's inactive-tab background and foreground in a focused window.
  // Colored backgrounds use secondary tones 90 (light) and 12 (dark).
  "Chrome default": ["#D3E3FD", "#1C1E22", "#474747", "#C2C3CC"],
  Classic: ["#E3E3E3", "#1C1E22", "#474747", "#C2C3CC"],
  Blue: ["#DAE2F9", "#172030", "#3E4759", "#BEC6DC"],
  "Cool gray": ["#E0E2EC", "#1C2027", "#44474E", "#C4C6D0"],
  Gray: ["#DBE4E6", "#182123", "#3F484A", "#BFC8CA"],
  Aqua: ["#CCE8E3", "#092421", "#324B48", "#B1CCC7"],
  Green: ["#D7E8CD", "#162312", "#3C4B37", "#BBCBB2"],
  Viridian: ["#DEE5D8", "#1B211A", "#424940", "#C2C9BD"],
  Citron: ["#EEE2BC", "#251F07", "#4E472A", "#D2C6A1"],
  Orange: ["#FFDCC7", "#2F1B0C", "#5B4130", "#E5BFA8"],
  Apricot: ["#F4DED3", "#281D16", "#52443C", "#D7C2B8"],
  Rose: ["#FFD9DF", "#30191E", "#5B3F44", "#E4BDC3"],
  Pink: ["#F3DDE0", "#281C1F", "#524345", "#D6C2C4"],
  Fuchsia: ["#F7DAEF", "#2B1A28", "#554151", "#DABFD2"],
  Violet: ["#EADEF7", "#231C2F", "#4B4358", "#CDC2DB"],
  // The custom Indigo preset follows the tab strip in the reference theme.
  Indigo: ["#E0E0F9", "#1A1B26", "#444559", "#FFFFFF"],
} satisfies Record<string, Palette>

const paletteEntries = Object.entries(palettes) as [
  ColorPreset["name"],
  Palette,
][]
const paletteIndexes = {
  background: { light: 0, dark: 1 },
  text: { light: 2, dark: 3 },
} as const

export const getColorPresets = (
  mode: ColorMode,
  kind: ColorKind
): ColorPreset[] => {
  const index = paletteIndexes[kind][mode]
  return paletteEntries.map(([name, colors]) => ({
    name,
    color: colors[index],
  }))
}

export const resolveColorPreference = (
  preference: ColorPreference | null,
  mode: ColorMode,
  kind: ColorKind
) => {
  if (typeof preference === "string") return preference
  if (preference)
    return palettes[preference.preset]?.[paletteIndexes[kind][mode]]
}

export const getLuminance = (hex: string) => {
  const linearChannel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return (
    0.2126 * linearChannel(1) +
    0.7152 * linearChannel(3) +
    0.0722 * linearChannel(5)
  )
}

export const getAutomaticTextColor = (mode: ColorMode, background?: string) => {
  const preferred = defaultColors[mode].text
  if (!background || !/^#[0-9a-f]{6}$/i.test(background)) return preferred

  const hex = background.toUpperCase()
  for (const [, [lightBg, darkBg, lightText, darkText]] of paletteEntries) {
    if (hex === lightBg) return lightText
    if (hex === darkBg) return darkText
  }

  const luminance = getLuminance(hex)
  const contrast = (text: string) => {
    const textLuminance = getLuminance(text)
    return (
      (Math.max(luminance, textLuminance) + 0.05) /
      (Math.min(luminance, textLuminance) + 0.05)
    )
  }
  if (contrast(preferred) >= 4.5) return preferred

  const opposite = defaultColors[mode === "dark" ? "light" : "dark"].text
  if (contrast(opposite) >= 4.5) return opposite

  return luminance > 0.179 ? "#000000" : "#FFFFFF"
}
