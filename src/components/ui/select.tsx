import {
  Select as ArkSelect,
  type CollectionItem,
  type SelectRootProps,
} from "@ark-ui/solid/select"
import { CheckIcon, ChevronsUpDownIcon } from "lucide-solid"
import { splitProps, type ComponentProps } from "solid-js"
import { Portal } from "solid-js/web"
import { cn } from "~/utils/cn"
import { inputVariants, type InputSize } from "./input"

function SelectRoot<T extends CollectionItem>(props: SelectRootProps<T>) {
  const [local, rest] = splitProps(props, ["positioning"])
  return (
    <ArkSelect.Root
      data-slot="select"
      lazyMount
      unmountOnExit
      positioning={{
        placement: "bottom-start",
        sameWidth: true,
        fitViewport: true,
        gutter: 4,
        ...local.positioning,
      }}
      {...rest}
    />
  )
}

type SelectTriggerProps = ComponentProps<typeof ArkSelect.Trigger> & {
  size?: InputSize
}

function SelectTrigger(props: SelectTriggerProps) {
  const [local, rest] = splitProps(props, ["class", "children", "size"])
  return (
    <ArkSelect.Control data-slot="select-control">
      <ArkSelect.Trigger
        data-slot="select-trigger"
        class={cn(
          inputVariants({ size: local.size }),
          "flex items-center gap-2 text-start text-sm data-placeholder-shown:text-muted-foreground/64",
          "data-[state=open]:border-primary data-[state=open]:ring-[3px] data-[state=open]:ring-ring/32",
          "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
          local.class
        )}
        {...rest}
      >
        {local.children}
        <ArkSelect.Indicator data-slot="select-indicator" class="ms-auto flex">
          <ChevronsUpDownIcon aria-hidden="true" />
        </ArkSelect.Indicator>
      </ArkSelect.Trigger>
    </ArkSelect.Control>
  )
}

function SelectValue(props: ComponentProps<typeof ArkSelect.ValueText>) {
  const [local, rest] = splitProps(props, ["class"])
  return (
    <ArkSelect.ValueText
      data-slot="select-value"
      class={cn("min-w-0 truncate", local.class)}
      {...rest}
    />
  )
}

type SelectContentProps = ComponentProps<typeof ArkSelect.Content> & {
  mount?: HTMLElement
}

function SelectContent(props: SelectContentProps) {
  const [local, rest] = splitProps(props, ["class", "mount"])
  return (
    <Portal mount={local.mount}>
      <ArkSelect.Positioner data-slot="select-positioner">
        <ArkSelect.Content
          data-slot="select-content"
          class={cn(
            "relative z-50 max-h-[min(24rem,var(--available-height))] overflow-y-auto overscroll-contain",
            "rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg/5 [scrollbar-color:var(--border)_transparent]",
            "origin-(--transform-origin) outline-none duration-100",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[98%]",
            "data-[placement^=bottom]:slide-in-from-top-2 data-[placement^=top]:slide-in-from-bottom-2",
            "motion-reduce:animate-none!",
            local.class
          )}
          {...rest}
        />
      </ArkSelect.Positioner>
    </Portal>
  )
}

function SelectItem(props: ComponentProps<typeof ArkSelect.Item>) {
  const [local, rest] = splitProps(props, ["class", "children"])
  return (
    <ArkSelect.Item
      data-slot="select-item"
      class={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-lg py-1.5 ps-2 pe-8 text-sm outline-hidden select-none",
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground",
        "data-disabled:pointer-events-none data-disabled:opacity-64",
        local.class
      )}
      {...rest}
    >
      <ArkSelect.ItemText
        data-slot="select-item-text"
        class="min-w-0 flex-1 wrap-anywhere"
      >
        {local.children}
      </ArkSelect.ItemText>
      <ArkSelect.ItemIndicator
        data-slot="select-item-indicator"
        class="absolute end-2"
      >
        <CheckIcon class="size-4 text-muted-foreground" aria-hidden="true" />
      </ArkSelect.ItemIndicator>
    </ArkSelect.Item>
  )
}

export const Select = Object.assign(SelectRoot, {
  Trigger: SelectTrigger,
  Value: SelectValue,
  Content: SelectContent,
  Item: SelectItem,
})
