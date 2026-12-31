import { t } from "~/utils/i18n"
import { For, createMemo, splitProps } from "solid-js"
import {
  ColorPicker as ParkColorPicker,
  type ColorPickerRootProps,
} from "~/components/ui/color-picker"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Text } from "~/components/ui/text"
import {
  getLuminance,
  type ColorPreference,
  type ColorPreset,
} from "~/utils/appearanceColors"
import { cn } from "~/utils/cn"

type ColorPickerProps = Omit<
  ColorPickerRootProps,
  "onValueChange" | "onValueChangeEnd"
> & {
  label: string
  presets: ColorPreset[]
  preference: ColorPreference | null
  automaticColor: string
  hideLabel?: boolean
  mount?: HTMLElement
  onColorChange: (color: ColorPreference | null) => void
}

export const ColorPicker = (props: ColorPickerProps) => {
  const [local, rest] = splitProps(props, [
    "class",
    "format",
    "label",
    "presets",
    "preference",
    "automaticColor",
    "hideLabel",
    "mount",
    "onColorChange",
  ])

  let trigger: HTMLButtonElement | undefined

  const automatic = () => typeof local.preference !== "string"
  const selectedPreset = createMemo(() => {
    const preference = local.preference
    if (preference && typeof preference !== "string") return preference.preset
    return local.presets.find(
      ({ color }) => color === rest.value?.toUpperCase()
    )?.name
  })

  const clearMatchingOverride = (color: string) => {
    if (
      !automatic() &&
      color === local.automaticColor &&
      color === rest.value?.toUpperCase()
    ) {
      local.onColorChange(null)
    }
  }

  return (
    <ParkColorPicker.Root
      {...rest}
      class={cn("flex-col", local.class)}
      format={local.format ?? "hsla"}
      positioning={{
        placement: "bottom-start",
        overlap: true,
        fitViewport: true,
        ...rest.positioning,
      }}
      onValueChange={(event) => {
        const color = event.value.toString("hex")
        if (automatic() && color === rest.value?.toUpperCase()) return
        local.onColorChange(color === local.automaticColor ? null : color)
      }}
      onValueChangeEnd={(event) =>
        clearMatchingOverride(event.value.toString("hex"))
      }
    >
      <ParkColorPicker.Label class={local.hideLabel ? "sr-only" : undefined}>
        {local.label}
      </ParkColorPicker.Label>
      <ParkColorPicker.Control>
        <ParkColorPicker.Input
          channel="hex"
          class="max-w-40"
          asChild={(inputProps) => (
            <Input
              {...inputProps()}
              dir="ltr"
              aria-label={t("hex", local.label)}
            />
          )}
        />
        <ParkColorPicker.Trigger
          asChild={(triggerProps) => (
            <Button
              {...triggerProps()}
              ref={trigger}
              size="icon-md"
              variant="outline"
            >
              <ParkColorPicker.ValueSwatch class="size-full rounded-md border-0" />
            </Button>
          )}
        />
        {automatic() && (
          <Text size="xs" class="text-muted-foreground">
            {t("automatic")}
          </Text>
        )}
      </ParkColorPicker.Control>

      <ParkColorPicker.Content
        class="max-h-(--available-height) w-56 min-w-0 gap-3 overflow-y-auto [--space:--spacing(2.5)]"
        mount={local.mount}
      >
        <div class="flex flex-col gap-1.5">
          <Text size="xs" class="font-medium text-foreground">
            {t("presets")}
          </Text>
          <ParkColorPicker.Context>
            {(picker) => (
              <ParkColorPicker.SwatchGroup
                aria-label={t("palette", local.label)}
                class="grid grid-cols-6 justify-items-center gap-1"
              >
                <For each={local.presets}>
                  {({ name, color }) => (
                    <ParkColorPicker.SwatchTrigger
                      aria-label={`${name} ${color}`}
                      aria-pressed={selectedPreset() === name}
                      data-state={
                        selectedPreset() === name ? "checked" : "unchecked"
                      }
                      title={`${name} · ${color}`}
                      class="size-7"
                      value={color}
                      asChild={(swatchProps) => (
                        <button
                          {...swatchProps()}
                          onClick={() => {
                            local.onColorChange(
                              color === local.automaticColor
                                ? null
                                : { preset: name }
                            )
                            picker().setOpen(false)
                            trigger?.focus({ preventScroll: true })
                          }}
                        >
                          <ParkColorPicker.Swatch
                            class="border border-black/15 dark:border-white/20"
                            data-state={
                              selectedPreset() === name
                                ? "checked"
                                : "unchecked"
                            }
                            value={color}
                          >
                            <ParkColorPicker.SwatchIndicator
                              hidden={selectedPreset() !== name}
                              class={
                                getLuminance(color) > 0.179
                                  ? "text-black"
                                  : undefined
                              }
                            />
                          </ParkColorPicker.Swatch>
                        </button>
                      )}
                    />
                  )}
                </For>
              </ParkColorPicker.SwatchGroup>
            )}
          </ParkColorPicker.Context>
        </div>

        <ParkColorPicker.Area class="h-30 shrink-0">
          <ParkColorPicker.AreaThumb />
        </ParkColorPicker.Area>
        <ParkColorPicker.View format="hsla">
          <ParkColorPicker.Slider channel="hue" />
        </ParkColorPicker.View>
      </ParkColorPicker.Content>
    </ParkColorPicker.Root>
  )
}
