import { createMemo, createSignal, onCleanup } from "solid-js"
import { moveSpeedDial, speedDials, type BookmarkDataType } from "~/stores"
import { foldersFirstView } from "~/utils/dialView"

type DragEvent = CustomEvent<{
  items: BookmarkDataType[]
  info: { id: string; trigger: string; source: string }
}>

export function useDialDrag(first: () => boolean) {
  const items = createMemo(() =>
    first() ? foldersFirstView(speedDials) : [...speedDials]
  )
  const [preview, setPreview] = createSignal<BookmarkDataType[]>()
  let start: BookmarkDataType[] = []
  const stop = () => {
    setPreview()
  }
  onCleanup(stop)
  function consider(event: DragEvent) {
    const { info, items: next } = event.detail
    if (info.trigger === "dragStopped") {
      stop()
      return
    }
    if (info.trigger === "dragStarted") {
      start = items().slice()
    }
    setPreview(next)
  }
  function finalize(event: DragEvent) {
    const { info, items: next } = event.detail
    const item = start.find((node) => node.id === info.id)
    if (info.source === "keyboard" && info.trigger !== "dragStopped")
      setPreview(next)
    else stop()
    if (!item || !speedDials.some((node) => node.id === item.id)) return
    if (info.trigger === "droppedOutsideOfAny") return
    const group = (nodes: BookmarkDataType[]) =>
      first() ? nodes.filter((node) => !!node.url === !!item.url) : nodes
    const position = (nodes: BookmarkDataType[]) =>
      group(nodes).findIndex((node) => node.id === item.id)
    const from = position(start),
      to = position(next)
    if (from === to || to < 0) return
    const neighbor = group(start)[to]
    if (neighbor?.index == null) return
    void moveSpeedDial(item, neighbor.index + (to > from ? 1 : 0))
    start = next.slice()
  }
  return { items: () => preview() ?? items(), consider, finalize }
}
