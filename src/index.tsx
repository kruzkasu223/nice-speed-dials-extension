/* @refresh reload */
import { t } from "~/utils/i18n"
import { LocalizedPage } from "~/components/LocalizedPage"
import "~/index.css"
import { render } from "solid-js/web"
import { App } from "~/App"

render(
  () => (
    <LocalizedPage title={() => t("newTab")}>
      <App />
    </LocalizedPage>
  ),
  document.getElementById("root")!
)
