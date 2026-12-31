import { XIcon } from "lucide-solid"
import { Show } from "solid-js"
import { notice, setNotice } from "~/stores"
import { Button } from "./ui/button"

export function DialStatus() {
  return (
    <Show when={notice()}>
      <div class="fixed bottom-5 inset-x-0 z-30 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-2 rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
        <span role="status" class="min-w-0 truncate">
          {notice()}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="Close"
          onClick={() => setNotice("")}
        >
          <XIcon />
        </Button>
      </div>
    </Show>
  )
}
