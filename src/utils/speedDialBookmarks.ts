import { browser, type Browser } from "wxt/browser"

type Node = Browser.bookmarks.BookmarkTreeNode

export const DEFAULT_SPEED_DIALS_FOLDER_NAME =
  import.meta.env.MODE === "development"
    ? "DEV_NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]"
    : "NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]"

export const isSeparator = (node: Node) =>
  "type" in node && node.type === "separator"

export const isFolder = (node: Node) => node.url == null && !isSeparator(node)
export const isWritable = (node: Node) =>
  !node.unmodifiable && node.folderType !== "managed"

// Shared by the new-tab page and background worker; keep this free of UI state.
export const findOrCreateSpeedDialsFolder = async () => {
  const results = await browser.bookmarks.search({
    title: DEFAULT_SPEED_DIALS_FOLDER_NAME,
  })
  const folder = results.find((bookmark) => !bookmark.url)
  return (
    folder ??
    browser.bookmarks.create({ title: DEFAULT_SPEED_DIALS_FOLDER_NAME })
  )
}

// Browser IDs are profile-local. Check ancestry again before writing from an
// old tab or dialog, since another window can move an entire subtree.
export async function requireDescendant(id: string, rootId: string) {
  let current: string | undefined = id
  while (current) {
    const [node]: Node[] = await browser.bookmarks.get(current)
    if (!node || !isWritable(node)) break
    if (node.id === rootId) return
    current = node.parentId
  }
  throw new Error("Bookmark is outside the current folder")
}

export function hasUrl(tree: Node, url: string, exceptId?: string): boolean {
  return (
    (tree.id !== exceptId && tree.url === url) ||
    !!tree.children?.some((child) => hasUrl(child, url, exceptId))
  )
}
