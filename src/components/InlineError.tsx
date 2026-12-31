import { CircleAlertIcon } from "lucide-solid"
import { cn } from "~/utils/cn"

export function InlineError(props: {
  children: string
  id?: string
  class?: string
}) {
  return (
    <p
      id={props.id}
      role="alert"
      class={cn(
        "flex items-start gap-1.5 wrap-anywhere text-sm leading-5 text-destructive-foreground",
        props.class
      )}
    >
      <CircleAlertIcon aria-hidden="true" class="mt-0.5 size-4 shrink-0" />
      {props.children}
    </p>
  )
}
