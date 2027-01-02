import { languagePreference } from "~/utils/language"
import { sourceFolderId } from "~/utils/speedDialBookmarks"
import { resetFolderLayouts } from "./useFolderLayout"
import { createSignal } from "solid-js"
import { storage } from "wxt/utils/storage"
import type { ColorPreference } from "~/utils/appearanceColors"

// Default values for reset functionality
export const DEFAULT_VALUES = {
  showSearch: true,
  responsiveGrid: false,
  foldersFirst: false,
  dimming: 0,
  blur: 0,
  gridColumns: undefined,
  dialSize: 112,
  dialRadius: "lg",
  showSpeedDialTitles: true,
  dialTextSize: 13,
  showAddNewButton: true,
  showSettingsButton: true,
  showHelpButton: true,
  openLinksInNewTab: false,
  rememberLastFolder: false,
  disableDragAndDrop: false,
  darkMode: true,
  mainBackgroundColor: null,
  mainTextColor: null,
  mainBackgroundImage: undefined,
}

export const showSearch = storage.defineItem<boolean>("local:showSearch", {
  fallback: true,
})
export const responsiveGrid = storage.defineItem<boolean>(
  "local:responsiveGrid",
  { fallback: false }
)
export const foldersFirst = storage.defineItem<boolean>("local:foldersFirst", {
  fallback: false,
})
export const dimming = storage.defineItem<number>("local:dimming", {
  fallback: 0,
})
export const blur = storage.defineItem<number>("local:blur", { fallback: 0 })

// Define storage items for all settings
export const gridColumns = storage.defineItem<number | undefined>(
  "local:gridColumns",
  { fallback: DEFAULT_VALUES.gridColumns, defaultValue: undefined }
)

export const dialSize = storage.defineItem<number>("local:dialSize", {
  fallback: DEFAULT_VALUES.dialSize,
})

export const dialRadius = storage.defineItem<string>("local:dialRadius", {
  fallback: DEFAULT_VALUES.dialRadius,
})

export const showSpeedDialTitles = storage.defineItem<boolean>(
  "local:showSpeedDialTitles",
  { fallback: DEFAULT_VALUES.showSpeedDialTitles }
)

export const dialTextSize = storage.defineItem<number>("local:dialTextSize", {
  fallback: DEFAULT_VALUES.dialTextSize,
})

export const showAddNewButton = storage.defineItem<boolean>(
  "local:showAddNewButton",
  { fallback: DEFAULT_VALUES.showAddNewButton }
)

export const showSettingsButton = storage.defineItem<boolean>(
  "local:showSettingsButton",
  { fallback: DEFAULT_VALUES.showSettingsButton }
)

export const showHelpButton = storage.defineItem<boolean>(
  "local:showHelpButton",
  { fallback: DEFAULT_VALUES.showHelpButton }
)

export const openLinksInNewTab = storage.defineItem<boolean>(
  "local:openLinksInNewTab",
  { fallback: DEFAULT_VALUES.openLinksInNewTab }
)

export const disableDragAndDrop = storage.defineItem<boolean>(
  "local:disableDragAndDrop",
  { fallback: DEFAULT_VALUES.disableDragAndDrop }
)

export const rememberLastFolder = storage.defineItem<boolean>(
  "local:rememberLastFolder",
  { fallback: DEFAULT_VALUES.rememberLastFolder }
)

export const lastOpenedFolderId = storage.defineItem<string | null>(
  "local:lastOpenedFolderId",
  { fallback: null }
)

export const darkMode = storage.defineItem<boolean>("local:darkMode", {
  fallback: DEFAULT_VALUES.darkMode,
})

export const mainBackgroundColor = storage.defineItem<ColorPreference>(
  "local:mainBackgroundColor"
)

export const mainTextColor = storage.defineItem<ColorPreference>(
  "local:mainTextColor"
)

export const mainBackgroundImage = storage.defineItem<string | undefined>(
  "local:mainBackgroundImage",
  { fallback: DEFAULT_VALUES.mainBackgroundImage, defaultValue: undefined }
)

export const toggleSettingsDrawer = storage.defineItem<boolean>(
  "local:toggleSettingsDrawer",
  { fallback: false }
)

// Reset all settings to defaults
export const resetAllSettings = async () => {
  await Promise.all([
    languagePreference.removeValue(),
    sourceFolderId.removeValue(),
    showSearch.removeValue(),
    responsiveGrid.removeValue(),
    foldersFirst.removeValue(),
    dimming.removeValue(),
    blur.removeValue(),
    gridColumns.setValue(DEFAULT_VALUES.gridColumns),
    resetFolderLayouts(),
    dialSize.setValue(DEFAULT_VALUES.dialSize),
    dialRadius.setValue(DEFAULT_VALUES.dialRadius),
    showSpeedDialTitles.setValue(DEFAULT_VALUES.showSpeedDialTitles),
    dialTextSize.setValue(DEFAULT_VALUES.dialTextSize),
    showAddNewButton.setValue(DEFAULT_VALUES.showAddNewButton),
    showSettingsButton.setValue(DEFAULT_VALUES.showSettingsButton),
    showHelpButton.setValue(DEFAULT_VALUES.showHelpButton),
    openLinksInNewTab.setValue(DEFAULT_VALUES.openLinksInNewTab),
    rememberLastFolder.setValue(DEFAULT_VALUES.rememberLastFolder),
    lastOpenedFolderId.removeValue(),
    disableDragAndDrop.setValue(DEFAULT_VALUES.disableDragAndDrop),
    darkMode.setValue(DEFAULT_VALUES.darkMode),
    mainBackgroundColor.removeValue(),
    mainTextColor.removeValue(),
    mainBackgroundImage.setValue(DEFAULT_VALUES.mainBackgroundImage),
  ])
}

// Reset individual setting
export const resetSetting = async (
  settingName: keyof typeof DEFAULT_VALUES
) => {
  const defaultValue = DEFAULT_VALUES[settingName]
  switch (settingName) {
    case "showSearch":
      return showSearch.removeValue()
    case "responsiveGrid":
      return responsiveGrid.removeValue()
    case "foldersFirst":
      return foldersFirst.removeValue()
    case "dimming":
      return dimming.removeValue()
    case "blur":
      return blur.removeValue()
    case "gridColumns":
      await gridColumns.setValue(defaultValue as number)
      break
    case "dialSize":
      await dialSize.setValue(defaultValue as number)
      break
    case "dialRadius":
      await dialRadius.setValue(defaultValue as string)
      break
    case "dialTextSize":
      await Promise.all([
        dialTextSize.setValue(DEFAULT_VALUES.dialTextSize),
        showSpeedDialTitles.setValue(DEFAULT_VALUES.showSpeedDialTitles),
      ])
      break
    case "showSpeedDialTitles":
      await showSpeedDialTitles.setValue(defaultValue as boolean)
      break
    case "showAddNewButton":
      await showAddNewButton.setValue(defaultValue as boolean)
      break
    case "showSettingsButton":
      await showSettingsButton.setValue(defaultValue as boolean)
      break
    case "showHelpButton":
      await showHelpButton.setValue(defaultValue as boolean)
      break
    case "openLinksInNewTab":
      await openLinksInNewTab.setValue(defaultValue as boolean)
      break
    case "disableDragAndDrop":
      await disableDragAndDrop.setValue(defaultValue as boolean)
      break
    case "rememberLastFolder":
      await rememberLastFolder.setValue(DEFAULT_VALUES.rememberLastFolder)
      await lastOpenedFolderId.removeValue()
      break
    case "darkMode":
      await darkMode.setValue(defaultValue as boolean)
      break
    case "mainBackgroundColor":
      await mainBackgroundColor.removeValue()
      break
    case "mainTextColor":
      await mainTextColor.removeValue()
      break
    case "mainBackgroundImage":
      await mainBackgroundImage.setValue(defaultValue as string)
      break
  }
}

const [isSettingDrawerOpen, setIsSettingDrawerOpen] = createSignal(false)

export { isSettingDrawerOpen, setIsSettingDrawerOpen }
