/* @refresh reload */
import { t } from "~/utils/i18n"
import { LocalizedPage } from "~/components/LocalizedPage"
import "~/index.css"
import { render } from "solid-js/web"
import { UpdateApp } from "~/UpdateApp"
import { useAppTheme } from "~/useAppTheme"

const UpdatePage = () => {
  useAppTheme({ useCustomBackground: false })
  return <UpdateApp />
}

render(
  () => (
    <LocalizedPage title={() => `${t("releaseNotes")} | Nice Speed Dials`}>
      <UpdatePage />
    </LocalizedPage>
  ),
  document.getElementById("root")!
)
