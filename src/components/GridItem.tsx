import { FolderInputIcon } from "lucide-solid"
import type { dropZone } from "~/utils/dialView"
import { t } from "~/utils/i18n"
import {
  DEFAULT_SPEED_DIALS_FOLDER_NAME,
  isWritable,
} from "~/utils/speedDialBookmarks"
import { createSignal, Show } from "solid-js"
import { Text } from "~/components/ui/text"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip"
import {
  type BookmarkDataType,
  getFolderIcon,
  DEFAULT_VALUES,
  type ModalTypes,
} from "~/stores"
import { isGenericFavicon } from "~/utils/getFaviconUrl"
import { getFaviconUrl } from "~/utils"
import { ContextMenu } from "./ContextMenu"
import { FolderIconGlyph } from "./FolderIconGlyph"

interface P {
  item: BookmarkDataType
  openModal: (type: ModalTypes, item?: BookmarkDataType) => void
  duplicateSpeedDial: (item: Partial<BookmarkDataType>) => void
  openFolder: (folder: BookmarkDataType) => void
  dropTarget?: ReturnType<typeof dropZone>
  showTitle: boolean
  textSize: number
  openInNewTab: boolean
}

// Scale only the content. The drag library measures the outer box to scroll.
const gridItemActionClass =
  "[#dnd-action-dragged-el_&]:scale-55 [#dnd-action-dragged-el_&]:translate-1/3 [#dnd-action-dragged-el_&]:rounded-[inherit] [#dnd-action-dragged-el_&]:bg-background [#dnd-action-dragged-el_&]:text-foreground block h-full w-full cursor-pointer border-0 bg-transparent p-2 font-[inherit] text-inherit no-underline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-ring"

const gridItemImageClass =
  "pointer-events-none h-full w-full select-none object-contain"

function monogram(title: string, url: string) {
  let label = title.trim()
  if (!label || label === url) {
    try {
      label = new URL(url).hostname.replace(/^www\./, "")
    } catch {
      label = ""
    }
  }
  return Array.from(label || url)[0]?.toLocaleUpperCase()
}

export const GridItem = (props: P) => {
  const [failed, setFailed] = createSignal("")
  const target = () => (props.openInNewTab ? "_blank" : "_self")

  const itemContent = () => (
    <div class="flex h-full w-full flex-col items-center justify-evenly">
      <div class="h-1/2 w-1/2 rounded-(--dial-radius,4px) p-2">
        <Show
          when={props.item.url}
          fallback={
            <FolderIconGlyph
              name={getFolderIcon(props.item.id)}
              class={gridItemImageClass}
            />
          }
        >
          {(url) => (
            <Show
              when={failed() !== url() && getFaviconUrl(url())}
              fallback={
                <span
                  data-monogram
                  class="grid h-full place-items-center text-[calc(var(--dial-size)*0.22)] leading-none font-medium"
                  aria-hidden="true"
                >
                  {monogram(props.item.title, url())}
                </span>
              }
            >
              {(src) => (
                <img
                  class={gridItemImageClass}
                  src={src()}
                  onLoad={async (e) => {
                    const page = url()
                    if (await isGenericFavicon(e.currentTarget)) setFailed(page)
                  }}
                  onError={() => setFailed(url())}
                  alt=""
                />
              )}
            </Show>
          )}
        </Show>
      </div>

      <Show when={props.showTitle}>
        <Tooltip
          positioning={{ placement: "bottom" }}
          closeOnPointerDown={false}
          openDelay={150}
          closeDelay={0}
        >
          <TooltipTrigger
            asChild={(triggerProps) => (
              <span
                {...triggerProps()}
                class="w-full truncate text-center"
                style={{
                  "font-size":
                    props.textSize === DEFAULT_VALUES.dialTextSize
                      ? undefined
                      : `${props.textSize}px`,
                }}
              >
                {props.item.title}
              </span>
            )}
          />

          <TooltipContent class="w-max max-w-[min(48rem,calc(100vw-2rem))] text-center wrap-anywhere">
            <Text size="sm" class="font-semibold">
              {props.item.title}
            </Text>
            <Show when={props.item.url}>
              <Text size="sm">{props.item.url}</Text>
            </Show>
          </TooltipContent>
        </Tooltip>
      </Show>
    </div>
  )

  return (
    <div
      data-dial-id={props.item.id}
      data-drop={props.dropTarget}
      classList={{
        "ring-2 ring-current": props.dropTarget === "inside",
        "overflow-hidden": !props.dropTarget || props.dropTarget === "inside",
      }}
      class="group/gridItem relative h-full w-full cursor-pointer [&#dnd-action-dragged-el]:pointer-events-none! [&#dnd-action-dragged-el]:z-5! [&#dnd-action-dragged-el]:overflow-visible [&#dnd-action-dragged-el]:border-transparent! [&#dnd-action-dragged-el]:bg-transparent! [&#dnd-action-dragged-el]:opacity-80! rounded-(--dial-radius,4px) border border-(--app-contrast-color)/15 bg-(--app-contrast-color)/4 transition-[background-color,border-color] duration-200 ease-out hover:border-(--app-contrast-color)/20 hover:bg-(--app-contrast-color)/10 focus-within:border-ring focus-within:bg-(--app-contrast-color)/10"
    >
      <Show when={props.dropTarget}>
        <Show
          when={props.dropTarget === "inside"}
          fallback={
            <span
              aria-hidden="true"
              class="pointer-events-none absolute inset-y-0 z-10 w-1 rounded-full bg-current ring-1 ring-black/35 before:absolute before:-top-0.5 before:-start-0.5 before:size-2 before:rounded-full before:bg-current after:absolute after:-bottom-0.5 after:-start-0.5 after:size-2 after:rounded-full after:bg-current"
              classList={{
                "-start-[7px]": props.dropTarget === "before",
                "-end-[7px]": props.dropTarget === "after",
              }}
            />
          }
        >
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-(--app-contrast-color)/15"
          >
            <span class="grid size-[48%] place-items-center rounded-lg bg-foreground text-background shadow-md">
              <FolderInputIcon class="size-2/3" />
            </span>
          </div>
        </Show>
      </Show>
      <Show
        when={
          isWritable(props.item) &&
          !props.item.folderType &&
          (props.item.url ||
            props.item.title !== DEFAULT_SPEED_DIALS_FOLDER_NAME)
        }
      >
        <ContextMenu
          item={props.item}
          openModal={props.openModal}
          duplicateSpeedDial={props.duplicateSpeedDial}
        />
      </Show>

      <Show
        when={props.item.url}
        fallback={
          <button
            type="button"
            data-dial-action=""
            class={gridItemActionClass + " scroll-mt-20"}
            onClick={() => props.openFolder(props.item)}
            aria-label={t("openFolder", props.item.title)}
            title={props.showTitle ? undefined : props.item.title}
          >
            {itemContent()}
          </button>
        }
      >
        {(url) => (
          <a
            data-dial-action=""
            class={gridItemActionClass + " scroll-mt-20"}
            href={url()}
            draggable={false}
            target={target()}
            rel={target() === "_blank" ? "noreferrer" : undefined}
            aria-label={t("openDial", props.item.title)}
            title={props.showTitle ? undefined : props.item.title}
          >
            {itemContent()}
          </a>
        )}
      </Show>
    </div>
  )
}
