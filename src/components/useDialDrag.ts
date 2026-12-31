import { createMemo, createSignal, onCleanup } from "solid-js"
import { moveSpeedDial, speedDials, type BookmarkDataType } from "~/stores"
import { foldersFirstView } from "~/utils/dialView"

type DragEvent = CustomEvent<{
  items: BookmarkDataType[]
  info: { id: string; trigger: string; source: string }
}>

// The drag library moves a placeholder across the list. Retain the original
// locations of folders so that a placeholder cannot displace the drop target.
export function useDialDrag(first: () => boolean) {
  const items = createMemo(() =>
    first() ? foldersFirstView(speedDials) : [...speedDials]
  )
  const [preview, setPreview] = createSignal<BookmarkDataType[]>()
  const [target, setTarget] = createSignal<string>()
  const [dragging, setDragging] = createSignal(false)
  let slots: {
    id: string
    left: number
    top: number
    width: number
    height: number
  }[] = []
  let start: BookmarkDataType[] = []
  const move = (event: PointerEvent) => {
    const crumb = Array.from(
      document.querySelectorAll<HTMLElement>("nav [data-parent-id]")
    ).find((el) => {
      const rect = el.getBoundingClientRect()
      return (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      )
    })
    const slot = slots.find(
      (rect) =>
        Math.abs(event.pageX - rect.left - rect.width / 2) <
          rect.width * 0.32 &&
        Math.abs(event.pageY - rect.top - rect.height / 2) < rect.height * 0.32
    )
    setTarget(crumb?.dataset.parentId ?? slot?.id)
  }
  const stop = () => {
    window.removeEventListener("pointermove", move, true)
    window.removeEventListener("pointerup", move, true)
    setDragging(false)
    setTarget()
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
      setDragging(true)
      if (info.source === "pointer") {
        slots = Array.from(
          (event.currentTarget as HTMLElement).children
        ).flatMap((el, i) => {
          const node = start[i]
          if (!node || node.url || node.id === info.id) return []
          const { left, top, width, height } = el.getBoundingClientRect()
          return [
            {
              id: node.id,
              left: left + scrollX,
              top: top + scrollY,
              width,
              height,
            },
          ]
        })
        window.addEventListener("pointermove", move, true)
        window.addEventListener("pointerup", move, true)
      }
    }
    if (target() && next.length === start.length) {
      const shadow = next.find((item) => "isDndShadowItem" in item)
      if (shadow) {
        setPreview(start.map((item) => (item.id === info.id ? shadow : item)))
        return
      }
    }
    setPreview(next)
  }
  function finalize(event: DragEvent) {
    const { info, items: next } = event.detail
    const item = start.find((node) => node.id === info.id)
    const destination = target()
    if (info.source === "keyboard" && info.trigger !== "dragStopped")
      setPreview(next)
    else stop()
    if (!item || !speedDials.some((node) => node.id === item.id)) return
    if (destination && destination !== item.id) {
      void moveSpeedDial(item, { parentId: destination })
      return
    }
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
    void moveSpeedDial(item, { index: neighbor.index + (to > from ? 1 : 0) })
    start = next.slice()
  }
  return {
    items: () => preview() ?? items(),
    consider,
    finalize,
    target,
    dragging,
  }
}
