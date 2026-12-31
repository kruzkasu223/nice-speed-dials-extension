import { XIcon } from "lucide-solid"
import { Show, createEffect, onCleanup } from "solid-js"
import {
  notice,
  setNotice,
  undoEntry,
  setUndoEntry,
  restoring,
  undoDeletion,
} from "~/stores"
import { t } from "~/utils/i18n"
import { Button } from "./ui/button"

export function DialStatus() {
  createEffect(() => {
    if (!undoEntry() || restoring() || notice()) return
    const timer = setTimeout(() => setUndoEntry(), 15000)
    onCleanup(() => clearTimeout(timer))
  })
  return (
    <Show when={notice() || undoEntry()}>
      <div class="fixed bottom-5 inset-x-0 z-30 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-2 rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
        <span
          role="status"
          class="min-w-0"
          classList={{ truncate: !notice(), "wrap-anywhere": !!notice() }}
        >
          {notice() ||
            t("deleted", undoEntry()?.snapshot.title || t("untitled"))}
        </span>
        <Show when={undoEntry()}>
          <Button
            variant="link"
            size="sm"
            disabled={restoring()}
            onClick={undoDeletion}
          >
            {t("undo")}
          </Button>
        </Show>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={restoring()}
          aria-label={t("close")}
          onClick={() => (notice() ? setNotice("") : setUndoEntry())}
        >
          <XIcon />
        </Button>
      </div>
    </Show>
  )
}
