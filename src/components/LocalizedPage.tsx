import { LocaleProvider } from "@ark-ui/solid"
import {
  createEffect,
  createSignal,
  onCleanup,
  Show,
  type ParentProps,
} from "solid-js"
import { setPageLanguage, t } from "~/utils/i18n"
import { watchLanguage } from "~/utils/language"

export function LocalizedPage(props: ParentProps<{ title: () => string }>) {
  const [ready, setReady] = createSignal(false)
  onCleanup(
    watchLanguage((messages) => {
      setPageLanguage(messages)
      setReady(true)
    })
  )
  createEffect(() => {
    if (ready()) document.title = props.title()
  })

  return (
    <Show when={ready()}>
      <LocaleProvider locale={t("languageCode")}>
        {props.children}
      </LocaleProvider>
    </Show>
  )
}
