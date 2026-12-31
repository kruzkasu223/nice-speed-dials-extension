import { createSignal, For, Show } from "solid-js"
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
import { Button } from "./ui/button"
import { Text } from "./ui/text"

type Choice = { id: string; label: string }
export function BookmarkSource() {
  const [choices, setChoices] = createSignal<Choice[]>()
  const [pending, setPending] = createSignal(false)
  const [error, setError] = createSignal(false)
  const load = async () => {
    setError(false)
    setPending(true)
    try {
      const [root] = await browser.bookmarks.getTree()
      if (!root) throw new Error("No bookmark tree")
      const list: Choice[] = []
      const visit = (node: BookmarkDataType, path: string[]) => {
        if (!isSourceFolder(node)) return
        const label =
          node.title === DEFAULT_SPEED_DIALS_FOLDER_NAME
            ? "Nice Speed Dials (default)"
            : node.title || "Untitled"
        const names = [...path, label]
        if (
          node.title !== DEFAULT_SPEED_DIALS_FOLDER_NAME ||
          node.id === activeSource()
        )
          list.push({ id: node.id, label: names.join(" / ") })
        for (const child of node.children ?? []) visit(child, names)
      }
      for (const node of root.children ?? []) visit(node, [])
      // Keep identical paths distinguishable in browser bookmark order.
      const occurrences = new Map<string, number>()
      for (const item of list) {
        const count = (occurrences.get(item.label) ?? 0) + 1
        occurrences.set(item.label, count)
        if (count > 1) item.label += " (" + count + ")"
      }
      setChoices(list)
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }
  const choose = async (id: string) => {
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
      setChoices(undefined)
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }
  return (
    <section class="space-y-2">
      <Text size="lg" class="font-bold">
        Home folder
      </Text>
      <Text size="sm">
        New tabs and right-click saves use this folder. Changes here also change
        your browser bookmarks.
      </Text>
      <Show
        when={choices()}
        fallback={
          <div class="flex items-center justify-between gap-2 max-sm:flex-col max-sm:items-start">
            <span dir="auto" class="max-w-full truncate text-sm">
              {activeSource()
                ? folderTree()?.title || "Untitled"
                : "Nice Speed Dials (default)"}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={pending()}
              onClick={load}
            >
              Choose folder
            </Button>
          </div>
        }
      >
        {(list) => (
          <select
            aria-label="Home folder"
            class="h-9 w-full truncate rounded-md border border-input bg-background px-2 text-sm"
            disabled={pending()}
            onChange={(event) => void choose(event.currentTarget.value)}
          >
            <option value="" selected={!activeSource()}>
              Nice Speed Dials (default)
            </option>
            <For each={list()}>
              {(item) => (
                <option value={item.id} selected={activeSource() === item.id}>
                  {item.label}
                </option>
              )}
            </For>
          </select>
        )}
      </Show>
      <Show when={activeSource()}>
        <Button
          variant="link"
          class="h-auto whitespace-normal px-0 py-1 text-start"
          size="sm"
          disabled={pending()}
          onClick={() => void choose("")}
        >
          Use the default folder
        </Button>
      </Show>
      <Show when={error()}>
        <Text role="alert" size="sm">
          Couldn’t select this folder. Try again.
        </Text>
      </Show>
    </section>
  )
}
