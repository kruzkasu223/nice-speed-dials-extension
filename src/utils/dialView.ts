import type { Browser } from "wxt/browser"

type Node = Browser.bookmarks.BookmarkTreeNode

export function fitColumns(preferred: number, size: number, width: number) {
  // The page has 16px padding on each side and an 8px gap between dials.
  return Math.min(
    preferred,
    Math.max(1, Math.floor((width - 32 + 8) / (size + 8)))
  )
}

export function foldersFirstView(items: Node[]) {
  return [
    ...items.filter((item) => !item.url),
    ...items.filter((item) => item.url),
  ]
}
