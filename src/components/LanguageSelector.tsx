import { createListCollection } from "@ark-ui/solid/select"
import { LanguagesIcon } from "lucide-solid"
import { createMemo, createSignal, For, Show } from "solid-js"
import { selectedLanguage, t } from "~/utils/i18n"
import { languages, saveLanguage } from "~/utils/language"
import { InlineError } from "./InlineError"
import { SettingItemTitle } from "./SettingItemTitle"
import { Select } from "./ui/select"

const options = Object.entries(languages).map(([value, label]) => ({
  value,
  label,
}))

export function LanguageSelector(props: { mount?: HTMLElement }) {
  const [error, setError] = createSignal(false)
  const collection = createMemo(() =>
    createListCollection({
      items: [{ value: "auto", label: t("browserLanguage") }, ...options],
    })
  )
  let pending = Promise.resolve()
  const change = (code: string) => {
    // Keep rapid keyboard selections in order while language files load.
    pending = pending.then(async () => {
      setError(false)
      try {
        await saveLanguage(code)
      } catch {
        setError(true)
      }
    })
  }

  return (
    <section class="space-y-2">
      <SettingItemTitle
        title={t("language")}
        showReset={!!selectedLanguage()}
        onReset={() => change("")}
      />
      <Select
        collection={collection()}
        positioning={{ boundary: props.mount }}
        value={[selectedLanguage() || "auto"]}
        onValueChange={({ value: [code] }) =>
          change(code === "auto" ? "" : (code ?? ""))
        }
      >
        <Select.Trigger
          aria-label={t("language")}
          aria-describedby={error() ? "language-error" : undefined}
          class="h-auto cursor-pointer py-2 hover:bg-accent/60"
        >
          <LanguagesIcon aria-hidden="true" />
          <Select.Value class="wrap-anywhere whitespace-normal" />
        </Select.Trigger>
        <Select.Content mount={props.mount} aria-label={t("language")}>
          <For each={collection().items}>
            {(item) => (
              <Select.Item item={item}>
                <span
                  dir="auto"
                  lang={
                    item.value === "auto"
                      ? undefined
                      : item.value.replace("_", "-")
                  }
                >
                  {item.label}
                </span>
              </Select.Item>
            )}
          </For>
        </Select.Content>
      </Select>
      <Show when={error()}>
        <InlineError id="language-error">{t("languageError")}</InlineError>
      </Show>
    </section>
  )
}
