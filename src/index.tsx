/* @refresh reload */
import { setPageLanguage, t } from "~/utils/i18n"
import { LocaleProvider } from "@ark-ui/solid"
import "~/index.css"
import { render } from "solid-js/web"
import { App } from "~/App"

setPageLanguage()
document.title = t("newTab")
render(
  () => (
    <LocaleProvider locale={document.documentElement.lang}>
      <App />
    </LocaleProvider>
  ),
  document.getElementById("root")!
)
