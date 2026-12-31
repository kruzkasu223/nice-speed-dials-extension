import { Tabs } from "@ark-ui/solid/tabs"
import { t } from "~/utils/i18n"
import { LanguageSelector } from "./LanguageSelector"
import { BookmarkSource } from "./BookmarkSource"
import {
  showSearch,
  foldersFirst,
  responsiveGrid,
  dimming,
  blur,
  activeSource,
} from "~/stores"
import {
  CircleOffIcon,
  HouseIcon,
  PaletteIcon,
  LayoutGridIcon,
  KeyboardIcon,
  InfoIcon,
  Undo2Icon,
  XIcon,
} from "lucide-solid"
import { Button } from "~/components/ui/button"
import { Drawer } from "~/components/ui/drawer"
import { Text } from "~/components/ui/text"
import {
  isSettingDrawerOpen,
  setIsSettingDrawerOpen,
  gridColumns,
  dialSize,
  dialRadius,
  showSpeedDialTitles,
  dialTextSize,
  showAddNewButton,
  showSettingsButton,
  openLinksInNewTab,
  rememberLastFolder,
  disableDragAndDrop,
  darkMode,
  mainBackgroundColor,
  mainBackgroundImage,
  mainTextColor,
  resetAllSettings,
  resetSetting,
  DEFAULT_VALUES,
  speedDials,
  folderPath,
  currentFolder,
  getFolderColumns,
  setFolderColumns,
} from "~/stores"
import { ColorPicker } from "./ColorPicker"
import { Divider } from "./Divider"
import { FileUpload } from "./FileUpload"
import { createStoredSignal } from "~/utils/createStoredSignal"
import { getColorPresets } from "~/utils/appearanceColors"
import { useNewTabAppearance } from "~/useAppTheme"
import {
  NumberInput,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputInput,
  NumberInputScrubber,
} from "~/components/ui/number-input"
import { Switch } from "~/components/ui/switch"
import {
  For,
  Show,
  createSignal,
  createMemo,
  onCleanup,
  type JSX,
} from "solid-js"
import { Slider } from "~/components/ui/slider"
import { getGridDimensions } from "~/utils"
import { AppreciationActions } from "./AppreciationActions"
import { Tooltip } from "./ui/tooltip"
import { SettingItemTitle } from "./SettingItemTitle"
import { InlineError } from "./InlineError"

const sections = [
  { key: "general", icon: HouseIcon },
  { key: "appearance", icon: PaletteIcon },
  { key: "layout", icon: LayoutGridIcon },
  { key: "shortcuts", icon: KeyboardIcon },
  { key: "about", icon: InfoIcon },
] as const

function SettingsNavigation() {
  const [labelsVisible, setLabelsVisible] = createSignal(false)
  // The drawer has a pixel cap. Keep tooltips in sync with the actual
  // label visibility when the user's text size changes independently.
  const observeLabel = (label: HTMLSpanElement) => {
    const observer = new ResizeObserver(() =>
      setLabelsVisible(label.offsetWidth > 0)
    )
    observer.observe(label)
    onCleanup(() => observer.disconnect())
  }

  return (
    <Tooltip
      disabled={labelsVisible()}
      positioning={{ placement: t("languageCode") === "ar" ? "right" : "left" }}
    >
      <Tabs.List
        aria-label={t("settings")}
        class="order-last flex w-[57px] shrink-0 flex-col gap-2 overflow-y-auto border-s p-[8px] sm:@min-[34rem]:w-[154px]"
      >
        <For each={sections}>
          {({ key, icon: Icon }) => (
            <Tooltip.Trigger
              value={key}
              asChild={(triggerProps) => (
                <div {...triggerProps()} class="shrink-0">
                  <Tabs.Trigger
                    value={key}
                    aria-label={t(key)}
                    class="flex min-h-[40px] w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-lg py-[8px] text-start text-sm font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-selected:bg-accent aria-selected:text-foreground sm:@min-[34rem]:justify-start sm:@min-[34rem]:px-2.5"
                  >
                    <Icon
                      size={20}
                      strokeWidth={1.8}
                      aria-hidden="true"
                      class="shrink-0"
                    />
                    <span
                      ref={key === "general" ? observeLabel : undefined}
                      class="hidden min-w-0 wrap-anywhere sm:@min-[34rem]:block"
                    >
                      {t(key)}
                    </span>
                  </Tabs.Trigger>
                </div>
              )}
            />
          )}
        </For>
      </Tabs.List>
      <Tooltip.Content>
        <Tooltip.Context>
          {(tooltip) => {
            const active = () =>
              sections.find(({ key }) => key === tooltip().triggerValue)
            return (
              <Show keyed when={active()}>
                {(section) => t(section.key)}
              </Show>
            )
          }}
        </Tooltip.Context>
      </Tooltip.Content>
    </Tooltip>
  )
}

function SettingsPanel(props: {
  section: (typeof sections)[number]["key"]
  children: JSX.Element
}) {
  return (
    <Tabs.Content
      value={props.section}
      class="min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-content]]:min-w-0!"
    >
      <Drawer.Body class="wrap-anywhere max-sm:px-4 max-sm:[&_button[data-slot=button]]:max-w-full max-sm:[&_button[data-slot=button]]:whitespace-normal">
        <h3 class="mb-5 border-b py-4 text-base font-semibold">
          {t(props.section)}
        </h3>
        {props.children}
      </Drawer.Body>
    </Tabs.Content>
  )
}

const RADII = [
  "none",
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
  "2xl",
  "3xl",
  "4xl",
] as const

const TEXT_SIZES = [
  { label: "none", size: 0 },
  { label: "xs", size: 10 },
  { label: "sm", size: 12 },
  { label: "md", size: 13 },
  { label: "lg", size: 14 },
  { label: "xl", size: 16 },
  { label: "2xl", size: 18 },
  { label: "3xl", size: 20 },
  { label: "4xl", size: 24 },
] as const

export const SettingsDrawer = () => {
  const [drawerContent, setDrawerContent] = createSignal<HTMLDivElement>()
  const [currentGridColumns] = createStoredSignal(
    gridColumns,
    DEFAULT_VALUES.gridColumns
  )
  const [currentDialSize] = createStoredSignal(
    dialSize,
    DEFAULT_VALUES.dialSize
  )
  const [currentDialRadius] = createStoredSignal(
    dialRadius,
    DEFAULT_VALUES.dialRadius
  )
  const [currentDialTextSize] = createStoredSignal(
    dialTextSize,
    DEFAULT_VALUES.dialTextSize
  )
  const [currentShowSpeedDialTitles] = createStoredSignal(
    showSpeedDialTitles,
    DEFAULT_VALUES.showSpeedDialTitles
  )
  const [currentShowAddNew] = createStoredSignal(
    showAddNewButton,
    DEFAULT_VALUES.showAddNewButton
  )
  const [currentShowSettings] = createStoredSignal(
    showSettingsButton,
    DEFAULT_VALUES.showSettingsButton
  )
  const [currentDisableDragDrop] = createStoredSignal(
    disableDragAndDrop,
    DEFAULT_VALUES.disableDragAndDrop
  )
  const [currentOpenLinksNewTab] = createStoredSignal(
    openLinksInNewTab,
    DEFAULT_VALUES.openLinksInNewTab
  )
  const [currentRememberLastFolder] = createStoredSignal(
    rememberLastFolder,
    DEFAULT_VALUES.rememberLastFolder
  )
  const appearance = useNewTabAppearance()
  const backgroundPresets = createMemo(() =>
    getColorPresets(appearance.mode(), "background")
  )
  const textPresets = createMemo(() =>
    getColorPresets(appearance.textMode(), "text")
  )

  // Calculate default columns when no custom value is set
  const defaultColumns = createMemo(() => {
    return getGridDimensions(speedDials.length).gridWidth
  })

  const isInsideFolder = () => folderPath().length > 1 || !!activeSource()
  const layoutColumns = () =>
    isInsideFolder()
      ? getFolderColumns(currentFolder()?.id ?? "")
      : currentGridColumns()
  const [layoutError, setLayoutError] = createSignal(false)
  const saveColumns = async (columns?: number) => {
    setLayoutError(false)
    try {
      if (isInsideFolder()) {
        const id = currentFolder()?.id
        if (!id) return
        await setFolderColumns(id, columns)
      } else {
        await gridColumns.setValue(columns)
      }
    } catch {
      setLayoutError(true)
    }
  }

  const handleBackgroundReset = async () => {
    // Update the visible state first so reset feels immediate.
    appearance.setBackgroundImage(undefined)
    await Promise.all([
      resetSetting("mainBackgroundColor"),
      resetSetting("dimming"),
      resetSetting("blur"),
      resetSetting("mainBackgroundImage"),
    ])
  }

  return (
    <Drawer.Root
      lazyMount
      unmountOnExit
      open={isSettingDrawerOpen()}
      onOpenChange={(e) => setIsSettingDrawerOpen(e.open)}
      swipeDirection="end"
    >
      <Drawer.Content
        class="max-[380px]:w-full sm:max-w-[602px]"
        ref={setDrawerContent}
        placement="right"
        variant="inset"
        draggable={false}
      >
        <Drawer.Header
          class="rounded-t-[inherit] border-b bg-muted/48 py-4 pe-16"
          title={t("settings")}
          description={t("settingsIntro")}
        />
        <Drawer.Close
          asChild={(closeProps) => (
            <Button
              {...closeProps()}
              aria-label={t("closeSettings")}
              variant="ghost"
              size="icon-lg"
              class="absolute top-4 end-4"
            >
              <XIcon aria-hidden="true" />
            </Button>
          )}
        />

        <Tabs.Root
          defaultValue="general"
          orientation="vertical"
          lazyMount
          unmountOnExit
          class="@container flex min-h-0 flex-1"
        >
          <SettingsNavigation />
          <SettingsPanel section="general">
            <BookmarkSource />
            <Divider class="my-3" />
            <LanguageSelector mount={drawerContent()} />
            <Divider class="my-3" />
            <div>
              <div class="flex items-center justify-between gap-2">
                <SettingItemTitle
                  title={t("remember")}
                  info={t("rememberHint")}
                />
                <Switch
                  aria-label={t("remember")}
                  checked={currentRememberLastFolder()}
                  onCheckedChange={(e) =>
                    rememberLastFolder.setValue(e.checked)
                  }
                />
              </div>
            </div>
            <Divider class="my-3" />
            <div>
              <div class="flex items-center justify-between gap-2">
                <SettingItemTitle title={t("openNew")} />
                <Switch
                  aria-label={t("openNew")}
                  checked={currentOpenLinksNewTab()}
                  onCheckedChange={(e) => openLinksInNewTab.setValue(e.checked)}
                />
              </div>
            </div>
            <Divider class="my-3" />
            <div>
              <div class="flex items-center justify-between gap-2">
                <SettingItemTitle title={t("disableDrag")} />
                <Switch
                  aria-label={t("disableDrag")}
                  checked={currentDisableDragDrop()}
                  onCheckedChange={(e) =>
                    disableDragAndDrop.setValue(e.checked)
                  }
                />
              </div>
            </div>
            <Divider class="my-3" />
            <Option
              setting={showSearch}
              label={t("showSearch")}
              fallback={true}
            />
            <Divider class="my-3" />
            <div>
              <div class="flex items-center justify-between gap-2">
                <SettingItemTitle title={t("showAdd")} />
                <Switch
                  aria-label={t("showAdd")}
                  checked={currentShowAddNew()}
                  onCheckedChange={(e) => showAddNewButton.setValue(e.checked)}
                />
              </div>
            </div>
            <Divider class="my-3" />
            <div>
              <div class="flex items-center justify-between gap-2">
                <SettingItemTitle
                  title={t("showSettings")}
                  info={t("settingsHint")}
                />
                <Switch
                  aria-label={t("showSettings")}
                  checked={currentShowSettings()}
                  onCheckedChange={(e) =>
                    showSettingsButton.setValue(e.checked)
                  }
                />
              </div>
            </div>
          </SettingsPanel>
          <SettingsPanel section="appearance">
            <div>
              <div class="flex items-center justify-between gap-2">
                <SettingItemTitle title={t("dark")} />
                <Switch
                  aria-label={t("dark")}
                  checked={appearance.isDarkMode()}
                  onCheckedChange={(e) => darkMode.setValue(e.checked)}
                />
              </div>
            </div>
            <Divider class="my-3" />
            <div>
              <SettingItemTitle
                title={t("mainBg")}
                subTitle={t("bgHint")}
                showReset
                onReset={handleBackgroundReset}
              />
              <ColorPicker
                class="mt-4"
                label={t("bgColor")}
                value={appearance.backgroundColor()}
                presets={backgroundPresets()}
                preference={appearance.savedBackgroundColor()}
                automaticColor={appearance.automaticBackgroundColor()}
                mount={drawerContent()}
                onColorChange={mainBackgroundColor.setValue}
              />

              <div class="flex items-center gap-2">
                <Divider />
                <Text class="my-2 font-bold">{t("or")}</Text>
                <Divider />
              </div>

              <FileUpload
                currentImage={appearance.backgroundImage()}
                accept="image/*"
                onFilesChange={async (files) => {
                  const file = files[0]
                  if (file) {
                    const reader = new FileReader()
                    reader.onloadend = async () => {
                      const base64String = reader.result as string
                      appearance.setBackgroundImage(base64String || undefined)
                      await mainBackgroundImage.setValue(
                        base64String || undefined
                      )
                    }
                    reader.readAsDataURL(file)
                  } else {
                    appearance.setBackgroundImage(undefined)
                    await mainBackgroundImage.setValue(undefined)
                  }
                }}
                onRemove={async () => {
                  appearance.setBackgroundImage(undefined)
                  await mainBackgroundImage.setValue(undefined)
                }}
              />
              <Show when={appearance.backgroundImage()}>
                <ImageSlider
                  setting={dimming}
                  label={t("dim")}
                  max={100}
                  suffix="%"
                  value={appearance.dim()}
                />
                <ImageSlider
                  setting={blur}
                  label={t("blur")}
                  max={24}
                  suffix="px"
                  value={appearance.radius()}
                />
              </Show>
            </div>
            <Divider class="my-3" />
            <div>
              <SettingItemTitle
                title={t("textColor")}
                subTitle={t("textHint")}
                showReset
                onReset={() => resetSetting("mainTextColor")}
              />
              <ColorPicker
                class="mt-4"
                label={t("textColor")}
                hideLabel
                value={appearance.textColor()}
                presets={textPresets()}
                preference={appearance.savedTextColor()}
                automaticColor={appearance.automaticTextColor()}
                mount={drawerContent()}
                onColorChange={mainTextColor.setValue}
              />
            </div>
          </SettingsPanel>
          <SettingsPanel section="layout">
            <div>
              <SettingItemTitle
                title={t("grid")}
                context={isInsideFolder() ? currentFolder()?.title : undefined}
                subTitle={t("gridHint")}
                showReset
                onReset={() => void saveColumns(undefined)}
              />
              <NumberInput
                class="mt-4 max-w-40"
                value={String(layoutColumns() ?? defaultColumns())}
                onValueChange={(e) => {
                  const value = Number(e.value)
                  if (
                    e.value.trim() &&
                    Number.isInteger(value) &&
                    value >= 1 &&
                    value <= 40
                  ) {
                    void saveColumns(value)
                  }
                }}
                min={1}
                max={40}
                step={1}
              >
                <NumberInputScrubber>{t("columns")}</NumberInputScrubber>
                <NumberInputGroup>
                  <NumberInputDecrement />
                  <NumberInputInput
                    class="text-center"
                    aria-describedby={
                      layoutError() ? "columns-error" : undefined
                    }
                  />
                  <NumberInputIncrement />
                </NumberInputGroup>
              </NumberInput>
              <Show when={layoutError()}>
                <InlineError id="columns-error" class="mt-2">
                  {t("layoutError")}
                </InlineError>
              </Show>
              <Option
                setting={responsiveGrid}
                label={t("responsive")}
                info={t("responsiveHint")}
                fallback={false}
              />
              <Option
                setting={foldersFirst}
                label={t("foldersFirst")}
                info={t("foldersFirstHint")}
                fallback={false}
              />
            </div>
            <Divider class="my-3" />
            <div>
              <SettingItemTitle
                title={t("size")}
                subTitle={t("sizeHint")}
                showReset
                onReset={() => resetSetting("dialSize")}
              />
              <Slider
                aria-label={[t("size")]}
                class="mt-4 mb-6"
                min={40}
                max={200}
                value={[currentDialSize()]}
                onValueChange={(e) => {
                  const val = e.value[0]
                  if (val !== undefined) {
                    dialSize.setValue(val)
                  }
                }}
                marks={[
                  { value: 40, label: "xs" },
                  { value: 60, label: "sm" },
                  { value: 80, label: "md" },
                  { value: 100, label: "lg" },
                  { value: 120, label: "xl" },
                  { value: 140, label: "2xl" },
                  { value: 160, label: "3xl" },
                  { value: 180, label: "4xl" },
                  { value: 200, label: "5xl" },
                ]}
              />
            </div>
            <Divider class="my-3" />
            <div>
              <SettingItemTitle
                title={t("radius")}
                showReset
                onReset={() => resetSetting("dialRadius")}
              />
              <Slider
                aria-label={[t("radius")]}
                getAriaValueText={({ value }) =>
                  value ? (RADII[value] ?? "") : t("none")
                }
                class="mt-4 mb-6"
                min={0}
                max={RADII.length - 1}
                value={[
                  Math.max(
                    0,
                    Math.min(
                      RADII.length - 1,
                      RADII.indexOf(
                        currentDialRadius() as (typeof RADII)[number]
                      ) || 0
                    )
                  ),
                ]}
                onValueChange={(e) => {
                  const val = e.value[0]
                  if (val !== undefined && RADII[val]) {
                    dialRadius.setValue(RADII[val])
                  }
                }}
                marks={RADII.map((borderRadius, index) => ({
                  value: index,
                  label:
                    index === 0 ? (
                      <CircleOffIcon aria-hidden="true" size={14} />
                    ) : (
                      borderRadius
                    ),
                }))}
              />
            </div>
            <Divider class="my-3" />
            <div>
              <SettingItemTitle
                title={t("textSize")}
                subTitle={t("textSizeHint")}
                showReset
                onReset={() => resetSetting("dialTextSize")}
              />
              <Slider
                aria-label={[t("textSize")]}
                class="mt-4 mb-6"
                min={0}
                max={TEXT_SIZES.length - 1}
                step={1}
                value={[
                  currentShowSpeedDialTitles()
                    ? TEXT_SIZES.reduce(
                        (nearest, item, index) =>
                          index > 0 &&
                          Math.abs(item.size - currentDialTextSize()) <
                            Math.abs(
                              (TEXT_SIZES[nearest]?.size ??
                                DEFAULT_VALUES.dialTextSize) -
                                currentDialTextSize()
                            )
                            ? index
                            : nearest,
                        3
                      )
                    : 0,
                ]}
                getAriaValueText={({ value }) =>
                  value ? (TEXT_SIZES[value]?.label ?? "md") : t("none")
                }
                onValueChange={(e) => {
                  const index = e.value[0]
                  if (index === undefined) return
                  const option = TEXT_SIZES[index]
                  if (!option) return
                  if (option.size === 0) {
                    void showSpeedDialTitles.setValue(false)
                  } else {
                    void Promise.all([
                      dialTextSize.setValue(option.size),
                      showSpeedDialTitles.setValue(true),
                    ])
                  }
                }}
                marks={TEXT_SIZES.map((option, value) => ({
                  value,
                  label:
                    value === 0 ? (
                      <CircleOffIcon aria-hidden="true" size={14} />
                    ) : (
                      option.label
                    ),
                }))}
              />
            </div>
          </SettingsPanel>
          <SettingsPanel section="shortcuts">
            <div class="text-sm">
              <p class="mb-2">{t("focusHint")}</p>
              <dl class="mt-3 grid grid-cols-[1fr_auto] gap-2">
                <dt>{t("navigate")}</dt>
                <dd>
                  <kbd>← ↑ ↓ →</kbd>
                </dd>
                <dt>{t("openItem")}</dt>
                <dd>
                  <kbd>Enter</kbd>
                </dd>
                <dt>{t("search")}</dt>
                <dd>
                  <kbd>/</kbd>
                </dd>
                <dt>{t("addItem")}</dt>
                <dd>
                  <kbd>A</kbd>
                </dd>
                <dt>{t("escapeHint")}</dt>
                <dd>
                  <kbd>Esc</kbd>
                </dd>
              </dl>
            </div>
          </SettingsPanel>
          <SettingsPanel section="about">
            <AppreciationActions />
          </SettingsPanel>
        </Tabs.Root>

        <Drawer.Footer class="gap-3">
          <Drawer.Close
            asChild={(closeProps) => (
              <Button {...closeProps()} variant="outline">
                {t("close")}
              </Button>
            )}
          />

          <Button variant="outline" onClick={resetAllSettings}>
            <Undo2Icon aria-hidden="true" /> {t("resetAll")}
          </Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  )
}

function Option(props: {
  setting: typeof showSearch
  label: string
  info?: string
  fallback: boolean
}) {
  const [checked] = createStoredSignal(props.setting, props.fallback)
  return (
    <div class="mt-4 flex items-center justify-between gap-2">
      <SettingItemTitle title={props.label} info={props.info} />
      <Switch
        aria-label={props.label}
        checked={checked()}
        onCheckedChange={(e) => props.setting.setValue(e.checked)}
      />
    </div>
  )
}

function ImageSlider(props: {
  setting: typeof dimming
  label: string
  max: number
  suffix: string
  value: number
}) {
  return (
    <div class="mt-4">
      <div class="flex items-center justify-between">
        <SettingItemTitle
          title={props.label}
          showReset
          onReset={() => void props.setting.removeValue()}
        />
        <span class="text-sm tabular-nums">
          {props.value}
          {props.suffix}
        </span>
      </div>
      <Slider
        aria-label={[props.label]}
        class="mt-2"
        min={0}
        max={props.max}
        step={1}
        value={[props.value]}
        onValueChange={(e) => void props.setting.setValue(e.value[0] ?? 0)}
      />
    </div>
  )
}
