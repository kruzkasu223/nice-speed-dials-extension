import {
  Toast,
  Toaster as ArkToaster,
  type CreateToasterReturn,
  useToastContext,
} from "@ark-ui/solid/toast"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-solid"
import { Match, Show, Switch } from "solid-js"
import { Portal } from "solid-js/web"
import { cn } from "~/utils/cn"
import { buttonVariants } from "./button"
import { Spinner } from "./spinner"

export { createToaster } from "@ark-ui/solid/toast"

export function Toaster(props: {
  toaster: CreateToasterReturn
  closeLabel: string
  busy?: boolean
}) {
  return (
    <Portal>
      <ArkToaster
        toaster={props.toaster}
        aria-label="Nice Speed Dials"
        class="@container z-30! w-[min(22.25rem,calc(100%-2rem))] data-[align=end]:start-auto! data-[align=end]:end-4!"
      >
        {(item) => {
          const toast = useToastContext()
          return (
            <Toast.Root
              inert={!toast().visible}
              aria-hidden={!toast().visible}
              data-slot="toast"
              class={cn(
                "relative z-(--z-index) flex w-full items-start justify-between gap-1.5 rounded-xl border bg-popover px-3.5 py-3 text-sm text-card-foreground shadow-lg/5 select-none",
                item().action && "@max-[20rem]:flex-col",
                "translate-x-(--x) translate-y-(--y) scale-(--scale) opacity-(--opacity)",
                "transition-[translate,scale,opacity] duration-250 ease-[cubic-bezier(0.21,1.02,0.73,1)]",
                "data-[state=closed]:duration-[300ms,300ms,150ms] data-[state=closed]:ease-[cubic-bezier(0.06,0.71,0.55,1)] motion-reduce:transition-none!"
              )}
              onKeyDown={(event) => {
                if (props.busy && event.key === "Escape") event.preventDefault()
              }}
            >
              <div class="flex min-w-0 items-start gap-1.5 @min-[20rem]:self-center">
                <span
                  data-slot="toast-icon"
                  aria-hidden="true"
                  class="shrink-0 [&_svg]:pointer-events-none [&_svg]:h-lh [&_svg]:w-4"
                >
                  <Switch fallback={<InfoIcon class="text-info" />}>
                    <Match when={item().type === "success"}>
                      <CircleCheckIcon class="text-success" />
                    </Match>
                    <Match when={item().type === "error"}>
                      <CircleAlertIcon class="text-destructive" />
                    </Match>
                    <Match when={item().type === "warning"}>
                      <TriangleAlertIcon class="text-warning" />
                    </Match>
                    <Match when={item().type === "loading"}>
                      <Spinner />
                    </Match>
                  </Switch>
                </span>
                <div class="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
                  <Toast.Title
                    data-slot="toast-title"
                    class="font-medium"
                    classList={{ "line-clamp-3": item().type === "success" }}
                  >
                    {item().title}
                  </Toast.Title>
                  <Show when={item().description}>
                    <Toast.Description
                      class="text-muted-foreground"
                      data-slot="toast-description"
                    >
                      {item().description}
                    </Toast.Description>
                  </Show>
                </div>
              </div>
              <div
                class={cn(
                  "flex max-w-full shrink-0 items-center gap-2",
                  item().action && "@max-[20rem]:self-end"
                )}
              >
                <Show when={item().action}>
                  {(action) => (
                    <Toast.ActionTrigger
                      data-slot="toast-action-trigger"
                      class={cn(
                        buttonVariants({ size: "sm", variant: "secondary" }),
                        "h-auto min-h-7 min-w-0 shrink py-1 whitespace-normal wrap-anywhere"
                      )}
                      disabled={props.busy}
                      onClick={(event) => {
                        // Keep Undo available until the restore succeeds.
                        event.preventDefault()
                        action().onClick()
                      }}
                    >
                      {action().label}
                    </Toast.ActionTrigger>
                  )}
                </Show>
                <Show when={item().closable !== false}>
                  <Toast.CloseTrigger
                    aria-label={props.closeLabel}
                    data-slot="toast-close-trigger"
                    class={cn(
                      buttonVariants({ size: "icon-xs", variant: "ghost" }),
                      "opacity-64 hover:opacity-100"
                    )}
                    disabled={props.busy}
                  >
                    <XIcon aria-hidden="true" />
                  </Toast.CloseTrigger>
                </Show>
              </div>
            </Toast.Root>
          )
        }}
      </ArkToaster>
    </Portal>
  )
}
