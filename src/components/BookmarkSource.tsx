import {
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  Show,
} from "solid-js"
import { browser } from "wxt/browser"
import {
  activeSource,
  folderTree,
  lastOpenedFolderId,
  type BookmarkDataType,
} from "~/stores"
import {
  DEFAULT_SPEED_DIALS_FOLDER_NAME,
  isSourceFolder,
  sourceFolderId,
} from "~/utils/speedDialBookmarks"
import { t } from "~/utils/i18n"
import { ChevronDownIcon, FolderOpenIcon } from "lucide-solid"
import { FolderSelector, type FolderChoice } from "./FolderSelector"
import { SettingItemTitle } from "./SettingItemTitle"
import { InlineError } from "./InlineError"
import { Button } from "./ui/button"
import { Text } from "./ui/text"

const DEFAULT_ID = "__default-home__"

function folderChoices(root: BookmarkDataType) {
  let home: FolderChoice | undefined
  const visit = (parent: BookmarkDataType): FolderChoice[] => {
    const occurrences = new Map<string, number>()
    const children: FolderChoice[] = []
    for (const node of parent.children ?? []) {
      if (!isSourceFolder(node)) continue
      if (
        node.title === DEFAULT_SPEED_DIALS_FOLDER_NAME &&
        !home &&
        node.id !== activeSource()
      ) {
        home = { id: DEFAULT_ID, title: t("defaultSource"), children: [] }
        home.children = visit(node)
        continue
      }
      const name =
        node.title === DEFAULT_SPEED_DIALS_FOLDER_NAME
          ? t("defaultSource")
          : node.title || t("untitled")
      const count = (occurrences.get(name) ?? 0) + 1
      occurrences.set(name, count)
      children.push({
        id: node.id,
        title: count > 1 ? name + " (" + count + ")" : name,
        children: visit(node),
      })
    }
    return children
  }
  const roots = visit(root)
  return [home ?? { id: DEFAULT_ID, title: t("defaultSource") }, ...roots]
}

export function BookmarkSource() {
  const [tree, setTree] = createSignal<BookmarkDataType>()
  const choices = createMemo(() => {
    const root = tree()
    return root && folderChoices(root)
  })
  let trigger!: HTMLButtonElement
  let picker: HTMLDivElement | undefined
  const selected = () =>
    activeSource() ? folderTree()?.title || t("untitled") : t("defaultSource")
  const close = () => {
    setTree(undefined)
    queueMicrotask(() => trigger?.focus({ preventScroll: true }))
  }
  const [pending, setPending] = createSignal(false)
  const [error, setError] = createSignal(false)
  // Handle the inner tree before the drawer's document-level Escape handler.
  createEffect(() => {
    if (!choices()) return
    const dismiss = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        event.isComposing ||
        !picker?.contains(document.activeElement)
      )
        return
      event.stopPropagation()
      event.preventDefault()
      close()
    }
    window.addEventListener("keydown", dismiss, true)
    onCleanup(() => window.removeEventListener("keydown", dismiss, true))
  })
  const load = async () => {
    setError(false)
    setPending(true)
    try {
      const [root] = await browser.bookmarks.getTree()
      if (!root) throw new Error("No bookmark tree")
      setTree(root)
      requestAnimationFrame(() => {
        const selected = picker?.querySelector<HTMLElement>(
          "[data-folder-id][data-selected]"
        )
        selected?.focus({ preventScroll: true })
        selected?.scrollIntoView({ block: "nearest" })
      })
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }
  const choose = async (id: string) => {
    if (pending()) return
    setError(false)
    setPending(true)
    try {
      if (id) {
        const [node] = await browser.bookmarks.get(id)
        if (!node || !isSourceFolder(node)) throw new Error("Invalid selection")
      }
      await lastOpenedFolderId.removeValue()
      if (id) await sourceFolderId.setValue(id)
      else await sourceFolderId.removeValue()
      close()
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }
  return (
    <section class="space-y-2">
      <SettingItemTitle
        title={t("homeFolder")}
        showReset={!!activeSource()}
        resetHint={t("restoreSource")}
        resetDisabled={pending()}
        onReset={() => void choose("")}
      />
      <Button
        ref={trigger}
        variant="outline"
        class="h-auto w-full justify-start gap-3 rounded-xl px-3 py-3 text-start aria-expanded:border-primary"
        disabled={pending()}
        aria-expanded={!!choices()}
        aria-label={t("chooseFolder")}
        aria-describedby={
          error() ? "home-folder-name home-folder-error" : "home-folder-name"
        }
        onClick={() => (choices() ? close() : void load())}
      >
        <FolderOpenIcon class="size-6 text-primary" aria-hidden="true" />
        <span class="min-w-0 flex-1">
          <span
            id="home-folder-name"
            dir="auto"
            class="line-clamp-2 whitespace-normal wrap-anywhere font-semibold"
          >
            {selected()}
          </span>
          <span class="block whitespace-normal text-xs text-muted-foreground">
            {t("chooseFolder")}
          </span>
        </span>
        <ChevronDownIcon
          classList={{ "rotate-180": !!choices() }}
          aria-hidden="true"
        />
      </Button>
      <Show when={choices()}>
        {(list) => (
          <div ref={picker} inert={pending()}>
            <FolderSelector
              roots={list()}
              value={activeSource() ?? DEFAULT_ID}
              label={t("homeFolder")}
              onChange={(id) => void choose(id === DEFAULT_ID ? "" : id)}
            />
          </div>
        )}
      </Show>
      <Show when={error()}>
        <InlineError id="home-folder-error">{t("sourceError")}</InlineError>
      </Show>
      <Text size="sm">{t("sourceHint")}</Text>
    </section>
  )
}
