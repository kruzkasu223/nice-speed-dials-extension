import { browser } from "wxt/browser"
import type messages from "../../public/_locales/en/messages.json"

export const t = (key: keyof typeof messages, value?: string) =>
  browser.i18n.getMessage(key, value)

export function setPageLanguage() {
  // An unsupported browser language can have a different writing direction
  // than the English fallback. Use the language of the actual messages.
  const language = t("languageCode")
  document.documentElement.lang = language
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr"
}
