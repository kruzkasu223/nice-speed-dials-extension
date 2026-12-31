import { createMemo, createSignal, For, onMount, Show } from "solid-js"
import { XIcon } from "lucide-solid"
import { folderTree, openFolder } from "~/stores"
import { findDials } from "~/utils/dialView"
import { t } from "~/utils/i18n"
import { Button } from "./ui/button"
import { Input } from "./ui/input"

export function QuickSearch(props: {
  close: (restoreFocus?: boolean) => void
  newTab: boolean
}) {
  let input!: HTMLInputElement
  let list!: HTMLDivElement
  const [query, setQuery] = createSignal("")
  const [selected, setSelected] = createSignal(0)
  const [limit, setLimit] = createSignal(50)
  const matches = createMemo(() => {
    const tree = folderTree()
    return tree && query().trim() ? findDials(tree, query(), t("home")) : []
  })
  onMount(() => input.focus())
  const onKey = (event: KeyboardEvent) => {
    if (
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return
    if (event.key === "Escape") {
      event.preventDefault()
      props.close()
      return
    }
    if (event.target !== input || !matches().length) return
    if (event.key === "Enter") {
      event.preventDefault()
      list.querySelector<HTMLElement>('[aria-selected="true"]')?.click()
      return
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return
    event.preventDefault()
    const index = Math.min(
      matches().length - 1,
      Math.max(0, selected() + (event.key === "ArrowDown" ? 1 : -1))
    )
    setSelected(index)
    setLimit(Math.max(index + 1, limit()))
    list
      .querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" })
  }
  return (
    <div class="relative ms-auto min-w-0 w-full max-w-sm" on:keydown={onKey}>
      <div class="flex items-center gap-1">
        <Input
          type="text"
          inputMode="search"
          ref={input}
          autocomplete="off"
          role="combobox"
          aria-controls="dial-matches"
          aria-expanded={!!query().trim()}
          aria-autocomplete="list"
          aria-activedescendant={
            matches()[selected()] ? "match-" + selected() : undefined
          }
          placeholder={t("search")}
          aria-label={t("search")}
          class="min-w-0 bg-background text-foreground dark:bg-background"
          onInput={(e) => {
            setQuery(e.currentTarget.value)
            setSelected(0)
            setLimit(50)
          }}
        />
        <Button
          variant="translucent"
          size="icon-md"
          aria-label={t("close")}
          onClick={() => props.close()}
        >
          <XIcon />
        </Button>
      </div>
      <Show when={query().trim()}>
        <div
          ref={list}
          role="listbox"
          id="dial-matches"
          class="absolute inset-x-0 top-full mt-2 max-h-[min(60vh,28rem)] overflow-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
          onScroll={(e) => {
            const el = e.currentTarget
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 100)
              setLimit((v) => v + 50)
          }}
        >
          <Show
            when={matches().length}
            fallback={
              <p role="status" class="p-3 text-sm">
                {t("noResults")}
              </p>
            }
          >
            <For each={matches().slice(0, limit())}>
              {({ item, path }, index) => (
                <a
                  id={"match-" + index()}
                  role="option"
                  aria-selected={index() === selected()}
                  tabIndex={-1}
                  href={item.url}
                  target={props.newTab ? "_blank" : "_self"}
                  rel="noreferrer"
                  class="block cursor-pointer rounded-md px-3 py-2 text-start text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
                  onMouseMove={() => setSelected(index())}
                  onClick={() => {
                    if (!item.url) void openFolder(item)
                    props.close(!!item.url)
                  }}
                >
                  <span class="block truncate font-medium" dir="auto">
                    {item.title || item.url || t("untitled")}
                  </span>
                  <span class="block truncate text-xs text-muted-foreground">
                    {path}
                    {item.url ? " · " + item.url : ""}
                  </span>
                </a>
              )}
            </For>
          </Show>
        </div>
      </Show>
    </div>
  )
}
