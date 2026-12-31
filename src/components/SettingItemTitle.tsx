import { FolderIcon, InfoIcon, RotateCcwIcon } from "lucide-solid"
import { Show } from "solid-js"
import { t } from "~/utils/i18n"
import { CustomTooltip } from "./CustomTooltip"
import { Button } from "./ui/button"
import { Text } from "./ui/text"

export const SettingItemTitle = (props: {
  title: string
  context?: string
  subTitle?: string
  showReset?: boolean
  resetHint?: string
  resetDisabled?: boolean
  info?: string
  onReset?: () => void
}) => {
  return (
    <>
      <div class="flex min-w-0 items-center gap-2">
        <Text size="lg" class="font-bold">
          {props.title}
        </Text>

        <Show when={props.context}>
          <span
            class="inline-flex min-w-0 max-w-[60%] items-center gap-1.5 rounded-md bg-foreground/6 px-2 py-0.5 text-xs font-medium text-muted-foreground"
            title={`${t("folder")}: ${props.context}`}
          >
            <FolderIcon size={12} class="shrink-0" aria-hidden="true" />
            <span class="sr-only">{t("folder")} </span>
            <span class="truncate">{props.context}</span>
          </span>
        </Show>

        <Show when={props.info}>
          <CustomTooltip
            content={props.info ?? ""}
            openDelay={0}
            positioning={{ placement: "top" }}
            class="max-w-xs text-center"
          >
            {(triggerProps) => (
              <Button
                {...triggerProps()}
                aria-label={t("aboutSetting", props.title)}
                variant="ghost"
                size="icon-xs"
              >
                <InfoIcon aria-hidden="true" />
              </Button>
            )}
          </CustomTooltip>
        </Show>

        <Show when={props.showReset}>
          <CustomTooltip
            content={props.resetHint ?? t("reset")}
            openDelay={0}
            positioning={{ placement: "top" }}
          >
            {(triggerProps) => (
              <Button
                {...triggerProps()}
                aria-label={t("resetSetting", props.title)}
                disabled={props.resetDisabled}
                variant="ghost"
                size="icon-xs"
                onClick={(e) => {
                  e.preventDefault()
                  props.onReset?.()
                }}
              >
                <RotateCcwIcon aria-hidden="true" />
              </Button>
            )}
          </CustomTooltip>
        </Show>
      </div>

      <Show when={props.subTitle}>
        <Text size="sm">{props.subTitle}</Text>
      </Show>
    </>
  )
}
