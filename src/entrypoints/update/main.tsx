/* @refresh reload */
import { setPageLanguage } from "~/utils/i18n"
import { LocaleProvider } from "@ark-ui/solid"
import "~/index.css"
import { render } from "solid-js/web"
import { UpdateApp } from "~/UpdateApp"
import { useAppTheme } from "~/useAppTheme"

const UpdatePage = () => {
  useAppTheme({ useCustomBackground: false })
  return <UpdateApp />
}

setPageLanguage()
render(
  () => (
    <LocaleProvider locale={document.documentElement.lang}>
      <UpdatePage />
    </LocaleProvider>
  ),
  document.getElementById("root")!
)
