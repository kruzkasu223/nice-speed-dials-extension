import { createEffect, createUniqueId, onCleanup } from "solid-js"
import {
  notice,
  setNotice,
  undoEntry,
  setUndoEntry,
  restoring,
  undoDeletion,
} from "~/stores"
import { t } from "~/utils/i18n"
import { createToaster, Toaster } from "./ui/toast"

export function DialStatus() {
  const toaster = createToaster({
    placement: "bottom-end",
    duration: Infinity,
    removeDelay: 300,
    // Ark matches an empty shortcut on every key. Leave Alt+T to the browser.
    hotkey: ["Disabled"],
  })

  // Only the newest deletion can be restored. Keep its lifetime independent
  // of toast updates, including a language change in another tab.
  createEffect(() => {
    if (!undoEntry() || restoring() || notice()) return
    const timer = setTimeout(() => setUndoEntry(), 15000)
    onCleanup(() => clearTimeout(timer))
  })

  let id: string | undefined
  createEffect(() => {
    const error = notice()
    const entry = undoEntry()
    if (!error && !entry) {
      if (id) toaster.dismiss(id)
      id = undefined
      return
    }
    id ??= createUniqueId()
    toaster.create({
      id,
      type: error ? "error" : "success",
      title: error || t("deleted", entry?.snapshot.title || t("untitled")),
      action: entry ? { label: t("undo"), onClick: undoDeletion } : undefined,
      onStatusChange({ status, src }) {
        if (status !== "dismissing" || src === "programmatic") return
        id = undefined
        if (error) setNotice("")
        else setUndoEntry()
      },
    })
  })
  return (
    <Toaster toaster={toaster} closeLabel={t("close")} busy={restoring()} />
  )
}
