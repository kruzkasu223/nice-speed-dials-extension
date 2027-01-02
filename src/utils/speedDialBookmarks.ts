import { browser, type Browser } from "wxt/browser"
import { storage } from "wxt/utils/storage"

type Node = Browser.bookmarks.BookmarkTreeNode

export const DEFAULT_SPEED_DIALS_FOLDER_NAME =
  import.meta.env.MODE === "development"
    ? "DEV_NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]"
    : "NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]"

export const sourceFolderId = storage.defineItem<string | null>(
  "local:sourceFolderId",
  { fallback: null }
)

export const isSeparator = (node: Node) =>
  "type" in node && node.type === "separator"

export const isFolder = (node: Node) => node.url == null && !isSeparator(node)
export const isWritable = (node: Node) =>
  !node.unmodifiable && node.folderType !== "managed"

export const isSourceFolder = (node: Node) =>
  !!node.parentId && isFolder(node) && isWritable(node)

async function findDefault() {
  const results = await browser.bookmarks.search({
    title: DEFAULT_SPEED_DIALS_FOLDER_NAME,
  })
  return results.find((node) => isFolder(node) && isWritable(node))
}

// Never redirect a save to a different folder on a transient API error.
export const findOrCreateSpeedDialsFolder = async (id: string | null) => {
  if (id) {
    const [node] = await browser.bookmarks.get(id)
    if (!node || !isSourceFolder(node))
      throw new Error("Unavailable bookmark folder")
    return node
  }
  const existing = await findDefault()
  if (existing) return existing

  // Multiple new tabs (or a context menu save) can all see an empty profile.
  // Recheck inside the same extension-wide lock before creating the v8 root.
  return navigator.locks.request(
    "create-speed-dials-home",
    async () =>
      (await findDefault()) ??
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
