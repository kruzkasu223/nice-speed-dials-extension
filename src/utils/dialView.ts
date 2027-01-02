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

export function findDials(root: Node, query: string, home: string) {
  const normalize = (value: string) =>
    value.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  const words = normalize(query).trim().split(/\s+/)
  const matches: { item: Node; path: string }[] = []
  if (!query.trim()) return matches
  function visit(folder: Node, path: string) {
    for (const item of folder.children ?? []) {
      if ("type" in item && item.type === "separator") continue
      const text = normalize(item.title + " " + (item.url ?? ""))
      if (words.every((word) => text.includes(word)))
        matches.push({ item, path })
      if (!item.url) visit(item, path + " / " + item.title)
    }
  }
  visit(root, home)
  return matches
}

// Coordinates are fractions of the tile. Keep the entire perimeter available
// for sorting, including the corners of a rounded folder.
export function dropZone(x: number, y: number, folder: boolean, rtl: boolean) {
  if (folder && Math.abs(x - 0.5) < 0.24 && Math.abs(y - 0.5) < 0.24)
    return "inside"
  return x > 0.5 !== rtl ? "after" : "before"
}
