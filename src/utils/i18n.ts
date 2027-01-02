import { createSignal } from "solid-js"
import {
  translate,
  type Dictionary,
  type MessageKey,
  isLanguage,
} from "./language"

const [dictionary, setDictionary] = createSignal<Dictionary>()

export const t = (key: MessageKey, value?: string) =>
  translate(dictionary(), key, value)

export const selectedLanguage = () => {
  const code = dictionary()?.languageCode.message.replace("-", "_") ?? ""
  return isLanguage(code) ? code : ""
}

export function setPageLanguage(messages: Dictionary | undefined) {
  // Use the resolved messages for direction, including English fallback.
  const language = translate(messages, "languageCode")
  document.documentElement.lang = language
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr"
  setDictionary(messages)
}
