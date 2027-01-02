import { t } from "~/utils/i18n"
import { HandHeartIcon, RotateCcwClockIcon, StarIcon } from "lucide-solid"
import { Show } from "solid-js"
import { browser } from "wxt/browser"
import { Button } from "~/components/ui/button"
import { Text } from "~/components/ui/text"

const REVIEW_URLS = {
  chrome:
    "https://chromewebstore.google.com/detail/nice-speed-dials/igdancpfkcmgelecddchfeijbofdcnaa/reviews",
  edge: "https://microsoftedge.microsoft.com/addons/detail/nice-speed-dials/bficopaolgfhkccfcnmfphkmnacekbil",
  firefox:
    "https://addons.mozilla.org/en-US/firefox/addon/nice-speed-dials/reviews/",
} as const

const SUPPORT_URL = "https://buymeacoffee.com/nsde"

export const AppreciationActions = (props: { isUpdatePage?: boolean }) => {
  const browserName = import.meta.env.BROWSER as keyof typeof REVIEW_URLS
  const open = (url: string) => browser.tabs.create({ url, active: true })

  return (
    <div
      class={props.isUpdatePage ? "flex flex-wrap gap-2" : "space-y-5 text-sm"}
    >
      <Show when={!props.isUpdatePage}>
        <div class="flex items-center gap-3 border-b pb-5">
          <img class="size-16 shrink-0" src="/icons/icon.svg" alt="" />
          <div class="min-w-0">
            <h4 class="text-xl font-semibold">Nice Speed Dials</h4>
            <Button
              class="h-auto max-w-full px-0 pt-2 pb-0 text-start whitespace-normal"
              size="sm"
              variant="link"
              onClick={() => open(browser.runtime.getURL("/update.html"))}
            >
              <RotateCcwClockIcon aria-hidden="true" />
              {t("whatsNew", browser.runtime.getManifest().version)}
            </Button>
          </div>
        </div>
      </Show>
      <div class="space-y-3">
        <Show when={!props.isUpdatePage}>
          <Text size="sm">{t("aboutHint")}</Text>
        </Show>
        <Button
          variant={props.isUpdatePage ? "translucent" : undefined}
          size="lg"
          onClick={() => open(REVIEW_URLS[browserName] ?? REVIEW_URLS.chrome)}
        >
          <StarIcon aria-hidden="true" /> {t("review")}
        </Button>
      </div>
      <div
        class="space-y-3"
        classList={{ "border-t pt-5": !props.isUpdatePage }}
      >
        <Show when={!props.isUpdatePage}>
          <Text size="sm">{t("supportHint")}</Text>
        </Show>
        <Button size="lg" onClick={() => open(SUPPORT_URL)}>
          <HandHeartIcon aria-hidden="true" /> {t("support")}
        </Button>
      </div>
    </div>
  )
}
