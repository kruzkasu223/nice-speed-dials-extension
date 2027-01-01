import { t } from "~/utils/i18n"
import { useDialDrag } from "./useDialDrag"
import { DialStatus } from "./DialStatus"
import { fitColumns } from "~/utils/dialView"
import {
  SearchIcon,
  XIcon,
  FolderOpenIcon,
  PlusIcon,
  SettingsIcon,
} from "lucide-solid"
// @ts-expect-error ts(2307)
import { dndzone } from "solid-dnd-directive"
import {
  For,
  createSignal,
  createEffect,
  createMemo,
  onCleanup,
  lazy,
  Show,
  Suspense,
} from "solid-js"
import {
  activeSource,
  showSearch,
  foldersFirst,
  responsiveGrid,
  navigateToParentFolder,
  loadError,
  handleBookmarkChange,
  duplicateSpeedDial,
  openFolder,
  openModal,
  speedDials,
  setIsSettingDrawerOpen,
  isSpeedDialsLoaded,
  folderPath,
  gridColumns,
  currentFolder,
  getFolderColumns,
  dialSize,
  dialRadius,
  showSpeedDialTitles,
  dialTextSize,
  showAddNewButton,
  showSettingsButton,
  disableDragAndDrop,
  DEFAULT_VALUES,
  openLinksInNewTab,
  isModalOpen,
  isSettingDrawerOpen,
  toggleSettingsDrawer,
} from "~/stores"
import { GridItem } from "./GridItem"
import { createStoredSignal } from "~/utils/createStoredSignal"
import { getGridDimensions } from "~/utils"
import { CustomTooltip } from "./CustomTooltip"
import { Button } from "./ui/button"
import { Text } from "./ui/text"
import { FolderBreadcrumb } from "./FolderBreadcrumb"

const QuickSearch = lazy(() =>
  import("./QuickSearch").then((m) => ({ default: m.QuickSearch }))
)
const InputModal = lazy(() =>
  import("./InputModal").then((m) => ({ default: m.InputModal }))
)
const SettingsDrawer = lazy(() =>
  import("./SettingsDrawer").then((m) => ({ default: m.SettingsDrawer }))
)

export const Grid = () => {
  dndzone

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

  // Keep these mounted after first use so their exit animations and focus restore run.
  const [modalMounted, setModalMounted] = createSignal(false)
  const [settingsMounted, setSettingsMounted] = createSignal(false)
  createEffect(() => {
    if (isModalOpen()) setModalMounted(true)
  })
  createEffect(() => {
    if (isSettingDrawerOpen()) setSettingsMounted(true)
  })
  onCleanup(
    toggleSettingsDrawer.watch((value) => {
      if (!value) return
      setIsSettingDrawerOpen((open) => !open)
      void toggleSettingsDrawer.setValue(false).catch(console.error)
    })
  )

  const [searchEnabled] = createStoredSignal(showSearch, true)
  const [searching, setSearching] = createSignal(false)
  const searchLabel = () => (searching() ? t("close") : t("search"))
  // Ark stops positioning on pointer down, before the click changes the label.
  const [exitingSearchLabel, setExitingSearchLabel] = createSignal<string>()
  const [fit] = createStoredSignal(responsiveGrid, false)
  const [first] = createStoredSignal(foldersFirst, false)
  let toolbar!: HTMLDivElement
  const drag = useDialDrag(first, () => toolbar)
  const [width, setWidth] = createSignal(document.documentElement.clientWidth)
  const observer = new ResizeObserver(() =>
    setWidth(document.documentElement.clientWidth)
  )
  observer.observe(document.documentElement)
  onCleanup(() => observer.disconnect())
  let searchButton: HTMLButtonElement | undefined
  const closeSearch = (restoreFocus = true) => {
    setSearching(false)
    if (restoreFocus)
      queueMicrotask(() => searchButton?.focus({ preventScroll: true }))
  }
  createEffect(() => {
    if (
      !searchEnabled() ||
      isSettingDrawerOpen() ||
      isModalOpen() ||
      loadError()
    )
      setSearching(false)
  })
  const keyDown = (event: KeyboardEvent) => {
    const el = event.target as HTMLElement
    if (
      !(el instanceof HTMLElement) ||
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      // Some layouts use Shift+7 to type a slash.
      (event.shiftKey && event.key !== "/") ||
      event.ctrlKey ||
      event.metaKey ||
      isModalOpen() ||
      isSettingDrawerOpen() ||
      !isSpeedDialsLoaded() ||
      loadError() ||
      drag.dragging() ||
      el.isContentEditable ||
      el.closest("input,textarea,select,[role=menu],[role=dialog]") ||
      document.querySelector("[role=menu][data-state=open]")
    )
      return
    if (event.key === "Escape") {
      if (searching()) closeSearch()
      else if (folderPath().length > 1) void navigateToParentFolder()
      else return
    } else if (searching()) return
    else if (event.key === "/" && searchEnabled()) setSearching(true)
    else if (
      (event.key.toLowerCase() === "a" ||
        (event.code === "KeyA" && !/^[a-z]$/i.test(event.key))) &&
      !event.repeat
    )
      openModal("ADD")
    else {
      const dir = document.dir === "rtl" ? -1 : 1
      const delta: Record<string, number> = {
        ArrowDown: gridDimensions().width,
        ArrowUp: -gridDimensions().width,
        ArrowRight: dir,
        ArrowLeft: -dir,
      }
      const step = delta[event.key]
      if (!step) return
      const cells = Array.from(
        document.querySelectorAll<HTMLElement>("[data-dial-action]")
      )
      if (!cells.length) return
      const index = cells.findIndex((cell) => cell.parentElement?.contains(el))
      const next =
        cells[
          index < 0 ? 0 : Math.max(0, Math.min(cells.length - 1, index + step))
        ]
      next?.focus({ preventScroll: true })
      next?.scrollIntoView({ block: "nearest", inline: "nearest" })
    }
    event.preventDefault()
  }
  window.addEventListener("keydown", keyDown)
  onCleanup(() => window.removeEventListener("keydown", keyDown))

  // Folders use automatic sizing unless they have their own override.
  const gridDimensions = createMemo(() => {
    const customColumns =
      folderPath().length > 1 || !!activeSource()
        ? getFolderColumns(currentFolder()?.id ?? "")
        : currentGridColumns()
    const count = drag.items().length
    const { gridWidth: preferred } = getGridDimensions(count, customColumns)
    const columns = fit()
      ? fitColumns(preferred, currentDialSize(), width())
      : preferred
    return { height: Math.ceil(count / columns), width: columns }
  })

  // Apply dial size and radius to CSS variables
  createEffect(() => {
    const size = currentDialSize()
    const radius = currentDialRadius()
    const radiusToken = `var(--radius-${radius}, var(--radius-sm))`

    document.documentElement.style.setProperty("--dial-size", `${size}px`)
    document.documentElement.style.setProperty("--dial-radius", radiusToken)
  })

  return (
    <>
      <Suspense>
        <Show when={modalMounted()}>
          <InputModal />
        </Show>
        <Show when={settingsMounted()}>
          <SettingsDrawer />
        </Show>
      </Suspense>

      <DialStatus />
      <div
        ref={toolbar}
        class="sticky top-2 z-10 flex w-full min-w-0 items-start gap-2"
      >
        <div class="grid min-w-0 flex-1 items-start">
          <div
            class="min-w-0 w-fit max-w-full [grid-area:1/1]"
            inert={searching()}
            classList={{ invisible: searching() }}
          >
            <FolderBreadcrumb target={drag.target()?.id} />
          </div>
          <Show when={searching()}>
            <Suspense>
              <QuickSearch
                close={closeSearch}
                newTab={currentOpenLinksNewTab()}
              />
            </Suspense>
          </Show>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <Show when={searchEnabled() && !loadError()}>
            <CustomTooltip
              content={exitingSearchLabel() ?? searchLabel()}
              onOpenChange={({ open }) =>
                setExitingSearchLabel(open ? undefined : searchLabel())
              }
            >
              {(props) => (
                <Button
                  {...props()}
                  ref={searchButton}
                  clickEffect={false}
                  variant="translucent"
                  size="icon-md"
                  aria-label={searchLabel()}
                  aria-expanded={searching()}
                  onClick={() =>
                    searching() ? closeSearch() : setSearching(true)
                  }
                >
                  <Show
                    when={searching()}
                    fallback={<SearchIcon aria-hidden="true" />}
                  >
                    <XIcon aria-hidden="true" />
                  </Show>
                </Button>
              )}
            </CustomTooltip>
          </Show>
          <Show when={currentShowAddNew() && !loadError()}>
            <CustomTooltip content={t("addItem")}>
              {(triggerProps) => (
                <Button
                  {...triggerProps()}
                  aria-label={t("addLabel")}
                  size="icon-md"
                  variant="translucent"
                  onClick={() => openModal("ADD")}
                >
                  <PlusIcon aria-hidden="true" />
                </Button>
              )}
            </CustomTooltip>
          </Show>

          <Show when={currentShowSettings() || loadError()}>
            <CustomTooltip content={t("settings")}>
              {(triggerProps) => (
                <Button
                  {...triggerProps()}
                  aria-label={t("openSettings")}
                  size="icon-md"
                  variant="translucent"
                  onClick={() => setIsSettingDrawerOpen(true)}
                >
                  <SettingsIcon aria-hidden="true" />
                </Button>
              )}
            </CustomTooltip>
          </Show>
        </div>
      </div>

      <Show
        when={!loadError()}
        fallback={
          <div class="max-w-sm space-y-3 text-center">
            <p role="alert">{t("loadError")}</p>
            <Button variant="outline" onClick={handleBookmarkChange}>
              {t("retry")}
            </Button>
          </div>
        }
      >
        <Show when={isSpeedDialsLoaded()}>
          <Show
            when={speedDials.length > 0}
            fallback={
              <div class="flex min-w-[min(420px,calc(100vw-32px))] flex-col items-center self-center gap-1.5 rounded-2xl  border border-(--app-contrast-color)/15 bg-(--app-contrast-color)/2 px-8 py-10.5 text-center animate-[fadeInAnimation_0.45s_ease-out] border-dashed">
                <div class="mb-1.5 grid size-13.5 place-items-center rounded-lg border border-(--app-contrast-color)/15 bg-(--app-contrast-color)/8">
                  <FolderOpenIcon size={28} />
                </div>
                <Text size="lg" class="font-semibold">
                  {t("empty")}
                </Text>
                <Text size="sm">{t("getStarted")}</Text>
                <Button class="mt-2" onClick={() => openModal("ADD")}>
                  <PlusIcon aria-hidden="true" />
                  {t("addItem")}
                </Button>
              </div>
            }
          >
            <div
              classList={{
                "[&_[data-dial-action]]:pointer-events-none [&_button:not([data-dial-action])]:invisible":
                  drag.dragging(),
              }}
              class="grid grid-cols-[repeat(var(--grid-width,3),var(--dial-size,112px))] grid-rows-[repeat(var(--grid-height,3),var(--dial-size,112px))] gap-2 animate-[fadeInAnimation_0.75s_ease-in-out]"
              style={{
                "--grid-width": gridDimensions().width.toString(),
                "--grid-height": gridDimensions().height.toString(),
              }}
              // @ts-expect-error ts(2322)
              use:dndzone={{
                items: drag.items,
                flipDurationMs: 0,
                dragDisabled: currentDisableDragDrop,
                centreDraggedOnCursor: false,
                morphDisabled: true,
                dropTargetStyle: {},
              }}
              on:consider={drag.consider}
              on:finalize={drag.finalize}
            >
              <For each={drag.items()}>
                {(item) => (
                  <GridItem
                    item={item}
                    dropTarget={
                      drag.target()?.id === item.id
                        ? drag.target()?.zone
                        : undefined
                    }
                    openModal={openModal}
                    duplicateSpeedDial={duplicateSpeedDial}
                    openFolder={openFolder}
                    showTitle={currentShowSpeedDialTitles()}
                    textSize={currentDialTextSize()}
                    openInNewTab={currentOpenLinksNewTab()}
                  />
                )}
              </For>
            </div>
          </Show>
        </Show>
      </Show>
    </>
  )
}
