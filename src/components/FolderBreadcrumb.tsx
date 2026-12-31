import { t } from "~/utils/i18n"
import { ChevronRightIcon, HomeIcon } from "lucide-solid"
import { For, Show } from "solid-js"
import { folderPath, getFolderIcon, navigateToFolder } from "~/stores"
import { cn } from "~/utils/cn"
import { FolderIconGlyph } from "./FolderIconGlyph"

export const FolderBreadcrumb = (props: { target?: string }) => {
  return (
    <Show when={folderPath().length > 1}>
      <nav
        class="min-w-0 max-w-full rounded-full border border-(--app-contrast-color)/10 bg-(--app-contrast-color)/4 p-0.75 backdrop-blur-md"
        aria-label={t("folderPath")}
      >
        <ol class="m-0 flex min-w-0 list-none flex-wrap items-center p-0 max-h-[25vh] overflow-y-auto">
          <For each={folderPath()}>
            {(folder, index) => {
              const isHome = () => index() === 0
              const isCurrent = () => index() === folderPath().length - 1

              return (
                <li class="flex min-w-0 items-center">
                  <Show when={!isHome()}>
                    <ChevronRightIcon
                      class="shrink-0 opacity-70 rtl:rotate-180"
                      size={14}
                      aria-hidden="true"
                    />
                  </Show>
                  <button
                    type="button"
                    data-parent-id={isCurrent() ? undefined : folder.id}
                    class={cn(
                      "inline-flex h-7.5 max-w-45 cursor-pointer items-center gap-1.5 rounded-full border-0 px-2.5 text-[13px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current disabled:cursor-default",
                      props.target === folder.id
                        ? "bg-foreground text-background"
                        : "bg-transparent text-inherit transition-[background-color] duration-150 enabled:hover:bg-(--app-contrast-color)/8 focus-visible:bg-(--app-contrast-color)/8 disabled:bg-(--app-contrast-color)/8"
                    )}
                    aria-current={isCurrent() ? "page" : undefined}
                    disabled={isCurrent()}
                    onClick={() => navigateToFolder(folder.id)}
                  >
                    <Show when={isHome()}>
                      <HomeIcon size={15} aria-hidden="true" />
                    </Show>
                    <Show when={!isHome()}>
                      <FolderIconGlyph
                        name={getFolderIcon(folder.id)}
                        size={15}
                        aria-hidden="true"
                      />
                    </Show>
                    <span class="truncate">
                      {isHome() ? t("home") : folder.title}
                    </span>
                  </button>
                </li>
              )
            }}
          </For>
        </ol>
      </nav>
    </Show>
  )
}
