import { browser } from "wxt/browser"
import { storage } from "wxt/utils/storage"
import type messages from "../../public/_locales/en/messages.json"

// Keep the order and names stable so users can find their way back even
// after choosing a language they don't read.
export const languages = {
  id: "Bahasa Indonesia",
  cs: "Čeština",
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  hu: "Magyar",
  nl: "Nederlands",
  pl: "Polski",
  pt_BR: "Português (Brasil)",
  vi: "Tiếng Việt",
  tr: "Türkçe",
  ru: "Русский",
  uk: "Українська",
  ar: "العربية",
  zh_CN: "简体中文（中国）",
  zh_TW: "繁體中文（台灣）",
  ja: "日本語",
  ko: "한국어",
} as const

export type Dictionary = typeof messages
export type MessageKey = keyof Dictionary
export const languagePreference = storage.defineItem<string>("local:language", {
  fallback: "",
})

export function translate(
  dictionary: Dictionary | undefined,
  key: MessageKey,
  value?: string
) {
  // All parameterized messages use one named placeholder. A callback keeps
  // dollar signs in bookmark names literal.
  return (
    dictionary?.[key]?.message.replaceAll("$value$", () => value ?? "") ??
    browser.i18n.getMessage(key, value)
  )
}

let cached: Dictionary | undefined

export function isLanguage(code: string): code is keyof typeof languages {
  return Object.hasOwn(languages, code)
}

async function loadLanguage(code: string) {
  if (!isLanguage(code)) return undefined
  const locale = code.replace("_", "-")
  if (cached?.languageCode.message === locale) return cached
  const response = await fetch(
    browser.runtime.getURL(`/_locales/${code}/messages.json`)
  )
  if (!response.ok) throw new Error("Unable to read language file")
  const dictionary: Dictionary = await response.json()
  if (dictionary.languageCode.message !== locale)
    throw new Error("Unexpected language")
  cached = dictionary
  return dictionary
}

export async function saveLanguage(code: string) {
  if (!code) return languagePreference.removeValue()
  // Check the packaged file before changing the preference in every tab.
  if (!(await loadLanguage(code))) throw new Error("Unsupported language")
  await languagePreference.setValue(code)
}

export function watchLanguage(
  apply: (dictionary: Dictionary | undefined) => void
) {
  // A slow initial storage read or file load must not undo a newer selection.
  let revision = 0
  const update = async (code: string | Promise<string>) => {
    const current = ++revision
    let dictionary: Dictionary | undefined
    try {
      dictionary = await loadLanguage(await code)
    } catch (error) {
      console.error(error)
    }
    if (current === revision) apply(dictionary)
  }
  const stop = languagePreference.watch(update)
  void update(languagePreference.getValue())
  return () => {
    revision++
    stop()
  }
}
