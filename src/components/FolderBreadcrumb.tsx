import { t } from "~/utils/i18n"
import { ChevronRightIcon, HomeIcon } from "lucide-solid"
import { createEffect, createSignal, For, on, onCleanup, Show } from "solid-js"
import { folderPath, getFolderIcon, navigateToFolder } from "~/stores"
import { cn } from "~/utils/cn"
import { FolderIconGlyph } from "./FolderIconGlyph"
import { CustomTooltip } from "./CustomTooltip"

// A very deep path can still overflow after the labels collapse. Scroll only
// the path, so opening a folder doesn't interfere with page scroll restoration.
function followPath(list: HTMLOListElement) {
  createEffect(
    on([folderPath, () => t("languageCode")], ([, language]) => {
      const observer = new ResizeObserver(() => {
        list.scrollLeft =
          language === "ar" ? -list.scrollWidth : list.scrollWidth
      })
      observer.observe(list)
      onCleanup(() => observer.disconnect())
    })
  )
}

export const FolderBreadcrumb = (props: { target?: string }) => {
  return (
    <Show when={folderPath().length > 1}>
      <nav
        class="w-fit max-w-full rounded-full border border-(--app-contrast-color)/10 bg-(--app-contrast-color)/4 p-0.75 backdrop-blur-md"
        aria-label={t("folderPath")}
      >
        <ol
          ref={followPath}
          class="m-0 flex list-none items-center overflow-x-auto overscroll-x-contain p-0 [scrollbar-width:none]"
        >
          <For each={folderPath()}>
            {(folder, index) => {
              let text!: HTMLSpanElement
              const [showLabel, setShowLabel] = createSignal(false)
              const isHome = () => index() === 0
              const isCurrent = () => index() === folderPath().length - 1
              const deep = () => folderPath().length > 3
              const label = () =>
                isHome() ? t("home") : folder.title || t("untitled")

              return (
                <CustomTooltip
                  content={label()}
                  class="max-w-[min(18rem,80vw)] wrap-anywhere"
                  open={showLabel() && !props.target}
                  onOpenChange={({ open }) =>
                    setShowLabel(
                      open &&
                        (!text.clientWidth ||
                          text.scrollWidth > text.clientWidth)
                    )
                  }
                >
                  {(trigger) => (
                    <li
                      {...trigger()}
                      class={cn(
                        "flex shrink-0 items-center",
                        deep()
                          ? "last:max-w-[min(100%,max(8rem,60%))]"
                          : "last:min-w-[min(100%,5rem)] last:shrink"
                      )}
                    >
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
                          "inline-flex h-7.5 min-w-0 max-w-45 cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 px-2.5 text-[13px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current disabled:pointer-events-none [&>svg]:shrink-0",
                          isHome() &&
                            "@max-[17rem]:w-7.5 @max-[17rem]:px-0 @max-[17rem]:[&>span]:hidden",
                          isCurrent() &&
                            "@max-[12rem]:px-2 @max-[12rem]:[&>svg]:hidden",
                          !isHome() &&
                            !isCurrent() &&
                            (deep()
                              ? "@max-[24rem]:w-7.5 @max-[24rem]:px-0 @max-[24rem]:[&>span]:hidden"
                              : "@max-[17rem]:max-w-21 @max-[14rem]:w-7.5 @max-[14rem]:px-0 @max-[14rem]:[&>span]:hidden"),
                          props.target === folder.id
                            ? "bg-foreground text-background"
                            : "bg-transparent text-inherit transition-[background-color] duration-150 enabled:hover:bg-(--app-contrast-color)/8 focus-visible:bg-(--app-contrast-color)/8 disabled:bg-(--app-contrast-color)/8"
                        )}
                        aria-label={label()}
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
                        <span ref={text} class="truncate">
                          {label()}
                        </span>
                      </button>
                    </li>
                  )}
                </CustomTooltip>
              )
            }}
          </For>
        </ol>
      </nav>
    </Show>
  )
}
