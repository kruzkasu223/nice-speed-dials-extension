const easeOut = "cubic-bezier(0.23, 1, 0.32, 1)"

function slotFrames(from: DOMRect, to: DOMRect, picked: boolean): Keyframe[] {
  const dx = from.left - to.left + (from.width - to.width) / 2
  const dy = from.top - to.top + (from.height - to.height) / 2
  const scale = from.width / to.width
  const start = {
    transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
    opacity: picked ? 0.8 : 1,
    easing: easeOut,
  }
  const end = { transform: "none", opacity: 1 }

  // A neighbor wrapping to the other end of a row shouldn't fly across
  // every intervening tile. Fade through the two edges instead.
  if (!picked && dy && Math.abs(dx) > to.width) {
    const edge = Math.sign(dx) * 8
    return [
      start,
      {
        offset: 0.5,
        transform: `translate(${dx + edge}px, ${dy}px)`,
        opacity: 0,
      },
      {
        offset: 0.5,
        transform: `translateX(${-edge}px)`,
        opacity: 0,
        easing: easeOut,
      },
      end,
    ]
  }
  return [start, end]
}

export function createDialDropMotion() {
  const active = new Set<Animation>()
  let frame = 0

  // Leave the library's outer box alone so edge scrolling still works.
  // Only the artwork follows the pointer, clear of the sticky toolbar.
  function position(point: PointerEvent | undefined, toolbar: HTMLElement) {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const ghost = document.getElementById("dnd-action-dragged-el")
      const preview = ghost?.querySelector<HTMLElement>("[data-dial-action]")
      if (!ghost || !preview) return
      const box = ghost.getBoundingClientRect()
      const { width } = preview.getBoundingClientRect()
      const top = toolbar.getBoundingClientRect().bottom + 6
      const cx = box.left + box.width / 2
      const cy = box.top + box.height / 2
      const x = Math.max(
        6,
        Math.min((point?.clientX ?? cx) + 6, innerWidth - width - 6)
      )
      const y = Math.max(
        top,
        Math.min((point?.clientY ?? cy) + 6, innerHeight - width - 6)
      )
      preview.style.translate = `${x + width / 2 - cx}px ${y + width / 2 - cy}px`
    })
  }

  function cancel() {
    cancelAnimationFrame(frame)
    for (const animation of active) animation.cancel()
    active.clear()
  }

  function play(el: HTMLElement, frames: Keyframe[], delay = 0) {
    const animation = el.animate(frames, {
      duration: 180,
      delay,
      fill: "backwards",
    })
    active.add(animation)
    animation.onfinish = animation.oncancel = () => active.delete(animation)
    return animation
  }

  function enterFolder(preview: HTMLElement, from: DOMRect, folder: DOMRect) {
    // Keep just the floating tile's artwork after the directive removes it.
    // This copy can't receive clicks, focus or another drag.
    const content = preview.firstElementChild
    if (!content) return
    const size = preview.offsetWidth
    const x = from.left + from.width / 2
    const y = from.top + from.height / 2
    const dx = folder.left + folder.width / 2 - x
    const dy = folder.top + folder.height / 2 - y
    const tile = document.createElement("div")
    tile.inert = true
    tile.dataset.dialPreview = ""
    tile.className =
      "pointer-events-none fixed z-20 rounded-(--dial-radius,4px) bg-background p-2 text-foreground"
    tile.style.width = tile.style.height = size + "px"
    tile.style.left = x - size / 2 + "px"
    tile.style.top = y - size / 2 + "px"
    tile.append(content)
    document.body.append(tile)
    const animation = play(tile, [
      {
        transform: `scale(${from.width / size})`,
        opacity: 0.8,
        easing: easeOut,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0 },
    ])
    const remove = () => tile.remove()
    animation.finished.then(remove, remove)
  }

  function capture(grid: HTMLElement, sourceId: string, folderId?: string) {
    cancelAnimationFrame(frame)
    // Read the visible preview before the directive snaps it back to the
    // pickup slot on mouseup. Its outer box is larger than the visible dial.
    const ghost = document.getElementById("dnd-action-dragged-el")
    const preview = ghost?.querySelector<HTMLElement>("[data-dial-action]")
    if (!ghost || !preview) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ghost.style.visibility = "hidden"
      return
    }

    const before = new Map<string, DOMRect>()
    for (const cell of grid.children) {
      const id = cell.getAttribute("data-dial-id")
      if (!id || id === sourceId) continue
      const box = cell.getBoundingClientRect()
      if (
        box.bottom >= 0 &&
        box.top <= innerHeight &&
        box.right >= 0 &&
        box.left <= innerWidth
      )
        before.set(id, box)
    }
    const release = preview.getBoundingClientRect()
    before.set(sourceId, release)
    const inGrid = folderId && before.get(folderId)
    if (folderId) {
      ghost.style.visibility = "hidden"
      const folder =
        inGrid ||
        document
          .querySelector(`nav [data-parent-id="${CSS.escape(folderId)}"]`)
          ?.getBoundingClientRect()
      if (folder) enterFolder(preview, release, folder)
    } else {
      // The library can take a frame to remove its clone. Hold it at the
      // release point until the real tile takes over in finalize.
      ghost.animate(
        { transform: ghost.style.transform || "none" },
        { fill: "forwards" }
      )
    }

    // Read the final positions together before starting any animations.
    return () => {
      const moves = []
      for (const cell of grid.children) {
        if (!(cell instanceof HTMLElement)) continue
        const id = cell.dataset.dialId
        const from = id && before.get(id)
        if (!from) continue
        const to = cell.getBoundingClientRect()
        if (
          !to.width ||
          (from.x === to.x && from.y === to.y && from.width === to.width)
        )
          continue
        moves.push({ cell, frames: slotFrames(from, to, id === sourceId) })
      }
      // Let the preview reach the receiving folder before it shifts slots.
      for (const { cell, frames } of moves) play(cell, frames, inGrid ? 100 : 0)
    }
  }
  return { position, capture, cancel }
}
