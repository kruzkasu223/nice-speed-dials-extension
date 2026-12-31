import { createEffect, createMemo, createSignal, on, onCleanup } from "solid-js"
import {
  folderTree,
  moveSpeedDial,
  speedDials,
  type BookmarkDataType,
} from "~/stores"
import { dropZone, foldersFirstView } from "~/utils/dialView"
import { isWritable } from "~/utils/speedDialBookmarks"
import { createDialDropMotion } from "./dialDropMotion"

type DragEvent = CustomEvent<{
  items: BookmarkDataType[]
  info: { id: string; trigger: string; source: string }
}>
type Target = { id: string; zone: ReturnType<typeof dropZone> }

export function useDialDrag(first: () => boolean, toolbar: () => HTMLElement) {
  const items = createMemo(() =>
    first() ? foldersFirstView(speedDials) : [...speedDials]
  )
  const [preview, setPreview] = createSignal<BookmarkDataType[]>()
  const [target, setTarget] = createSignal<Target>()
  const [dragging, setDragging] = createSignal(false)
  let start: BookmarkDataType[] = []
  let source: BookmarkDataType | undefined
  let grid: HTMLElement
  let placeholder: BookmarkDataType & { isDndShadowItem: true }
  let point: PointerEvent | undefined
  const motion = createDialDropMotion()
  let settle: (() => void) | undefined
  onCleanup(motion.cancel)

  function hitTest({
    clientX: x,
    clientY: y,
  }: PointerEvent): Target | undefined {
    const hit = document.elementFromPoint(x, y)
    const parent = hit?.closest<HTMLElement>("nav [data-parent-id]")?.dataset
      .parentId
    if (parent) return { id: parent, zone: "inside" }
    if (!source || !hit || !grid.contains(hit)) return
    // The pointer can be in a rounded corner or the 8px gutter. Check
    // live bounds to account for scrolling or resizing during the drag.
    let cell = hit.closest("[data-dial-id]")
    if (!cell) {
      cell =
        Array.from(grid.children).find((el) => {
          const r = el.getBoundingClientRect()
          return (
            x >= r.left - 4 &&
            x < r.right + 4 &&
            y >= r.top - 4 &&
            y < r.bottom + 4
          )
        }) ?? null
    }
    if (!cell) return
    const id = cell.getAttribute("data-dial-id")
    const node = start.find((item) => item.id === id)
    if (!node || node.id === source.id) return
    const rect = cell.getBoundingClientRect()
    const zone = dropZone(
      (x - rect.left) / rect.width,
      (y - rect.top) / rect.height,
      !node.url && isWritable(node),
      document.dir === "rtl"
    )
    if (zone !== "inside" && first() && !!source.url !== !!node.url) {
      // In grouped view, indicate the nearest legal position in the same group.
      const boundary = source.url
        ? start.find((item) => item.url)
        : start.findLast((item) => !item.url)
      if (!boundary || boundary.id === source.id) return
      return { id: boundary.id, zone: source.url ? "before" : "after" }
    }
    return { id: node.id, zone }
  }

  const update = () => {
    const next = point && hitTest(point)
    motion.position(point, toolbar())
    if (next?.id !== target()?.id || next?.zone !== target()?.zone)
      setTarget(next)
  }
  const move = (event: PointerEvent) => {
    point = event
    update()
  }
  function detachPointer() {
    window.removeEventListener("pointermove", move, true)
    window.removeEventListener("pointerup", release, true)
    window.removeEventListener("pointercancel", cancelDrag, true)
    window.removeEventListener("keydown", escape, true)
    window.removeEventListener("scroll", update, true)
    window.removeEventListener("resize", update)
    point = undefined
  }
  function release(event?: PointerEvent) {
    if (event) move(event)
    else setTarget()
    detachPointer()
    const drop = target()
    if (source)
      settle = motion.capture(
        grid,
        source.id,
        drop?.zone === "inside" ? drop.id : undefined
      )
  }
  function cancelDrag() {
    release()
    // The directive only ends pointer drags on window mouseup/touchend.
    // Run its normal cleanup with the destination already cleared.
    window.dispatchEvent(new MouseEvent("mouseup"))
  }
  function escape(event: KeyboardEvent) {
    if (event.key !== "Escape" || event.isComposing) return
    event.preventDefault()
    cancelDrag()
  }
  const stop = () => {
    detachPointer()
    setDragging(false)
    setTarget()
    setPreview()
  }
  onCleanup(stop)
  // Replace the drop preview with the browser's order on success or recovery.
  createEffect(
    on(
      folderTree,
      () => {
        if (!dragging()) setPreview()
      },
      { defer: true }
    )
  )

  function consider(event: DragEvent) {
    const { info, items: next } = event.detail
    if (info.trigger === "dragStopped") {
      stop()
      return
    }
    if (info.trigger === "dragStarted") {
      motion.cancel()
      settle = undefined
      start = (preview() ?? items()).slice()
      source = start.find((item) => item.id === info.id)
      setDragging(true)
      if (info.source === "pointer" && source) {
        grid = event.currentTarget as HTMLElement
        placeholder = { ...source, isDndShadowItem: true }
        motion.position(point, toolbar())
        window.addEventListener("pointermove", move, true)
        window.addEventListener("pointerup", release, true)
        window.addEventListener("pointercancel", cancelDrag, true)
        window.addEventListener("keydown", escape, true)
        window.addEventListener("scroll", update, true)
        window.addEventListener("resize", update)
      }
    }
    // Pin the library's placeholder to the pickup slot. Moving it to each
    // hovered index makes the very folder under the pointer jump away.
    setPreview(
      info.source === "pointer"
        ? start.map((item) => (item === source ? placeholder : item))
        : next
    )
  }

  function drop(item: BookmarkDataType, destination?: Target) {
    if (!destination) return
    const remaining = start.filter((node) => node !== item)
    if (destination.zone === "inside") {
      void moveSpeedDial(item, { parentId: destination.id })
    } else {
      const at = remaining.findIndex((node) => node.id === destination.id)
      const neighbor = remaining[at]
      if (neighbor?.index == null) return
      const offset = destination.zone === "after" ? 1 : 0
      if (at + offset === start.indexOf(item)) return
      remaining.splice(at + offset, 0, item)
      // Chromium takes a gap index in the original folder, before removal.
      void moveSpeedDial(item, { index: neighbor.index + offset })
    }
    return remaining
  }

  function finalize(event: DragEvent) {
    const { info, items: next } = event.detail
    const item = source
    const destination = target()
    if (info.source === "keyboard" && info.trigger !== "dragStopped")
      setPreview(next)
    else stop()
    if (!item || !speedDials.some((node) => node.id === item.id)) return

    if (info.source === "pointer") {
      // The directive finishes cleaning up the original slot after finalize.
      // A cancelled or no-op drop animates back to the unchanged order.
      const animate = settle
      settle = undefined
      const order = drop(item, destination)
      queueMicrotask(() => {
        if (order) setPreview(order)
        animate?.()
      })
      return
    }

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
