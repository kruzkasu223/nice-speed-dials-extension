import {
  getFolderColumns,
  setFolderColumns,
  removeFolderLayouts,
} from "./useFolderLayout"
import {
  findOrCreateSpeedDialsFolder,
  requireDescendant,
  isWritable,
  isFolder,
  isSeparator,
  DEFAULT_SPEED_DIALS_FOLDER_NAME,
} from "~/utils/speedDialBookmarks"
import {
  batch,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
} from "solid-js"
import { createStore, reconcile } from "solid-js/store"
// import { notify } from '~/components/Toast'
import { getGridDimensions } from "~/utils"
import { createRefreshScheduler } from "~/utils/createRefreshScheduler"
import { type Browser, browser } from "wxt/browser"
import { lastOpenedFolderId, rememberLastFolder } from "./useSettings"
import {
  DEFAULT_FOLDER_ICON,
  getFolderIcon,
  removeFolderIcons,
  setFolderIcon,
} from "./useFolderIcons"

export type BookmarkDataType = Browser.bookmarks.BookmarkTreeNode
export type SpeedDialValues = Partial<BookmarkDataType> & { icon?: string }

const BOOKMARK_EVENTS = [
  "onChanged",
  "onCreated",
  "onMoved",
  "onRemoved",
  ...(import.meta.env.BROWSER !== "firefox"
    ? (["onChildrenReordered"] as const)
    : ([] as const)),
] as const

export const ADD_NEW_SPEED_DIALS_ITEM: BookmarkDataType = {
  id: "ADD",
  title: "Add New",
  syncing: false,
}

export const SETTINGS_SPEED_DIALS_ITEM: BookmarkDataType = {
  id: "SETTINGS",
  title: "Settings",
  syncing: false,
}

const [defaultSpeedDialsFolder, setDefaultSpeedDialsFolder] =
  createSignal<BookmarkDataType>()
const [currentFolder, setCurrentFolder] = createSignal<BookmarkDataType>()
const [folderPath, setFolderPath] = createSignal<BookmarkDataType[]>([])
const [folderTree, setFolderTree] = createSignal<BookmarkDataType>()
const [isSpeedDialsLoaded, setIsSpeedDialsLoaded] = createSignal(false)

const hasFolders = createMemo(
  () => folderTree()?.children?.some((child) => !child.url) ?? false
)

const [speedDials, setSpeedDials] = createStore<BookmarkDataType[]>([])

const speedDialsGrid = createMemo(() => {
  const { gridHeight: height, gridWidth: width } = getGridDimensions(
    speedDials?.length || 0
  )
  return { height, width }
})

const getDefaultSpeedDialsFolder = async () => {
  const cachedFolder = defaultSpeedDialsFolder()

  if (cachedFolder) {
    try {
      const [folder] = await browser.bookmarks.get(cachedFolder.id)
      if (folder && !folder.url) return folder
    } catch {
      setDefaultSpeedDialsFolder(undefined)
    }
  }

  const folder = await findOrCreateSpeedDialsFolder()
  setDefaultSpeedDialsFolder(folder)
  return folder
}

let treeVersion = 0
let loadedTreeVersion = -1
let folderIndex = new Map<string, BookmarkDataType>()

const getFolderSnapshot = async () => {
  if (folderTree() && loadedTreeVersion === treeVersion) return folderTree()!
  const version = treeVersion
  const root = await getDefaultSpeedDialsFolder()
  const [tree] = await browser.bookmarks.getSubTree(root.id)
  if (!tree) throw new Error("Speed dials folder was not found")
  const index = new Map<string, BookmarkDataType>()
  const pending = [tree]
  while (pending.length) {
    const node = pending.pop()!
    if (node.url) continue
    index.set(node.id, node)
    for (const child of node.children ?? []) {
      if (!child.url) pending.push(child)
    }
  }
  folderIndex = index
  loadedTreeVersion = version
  return tree
}

const getFolderPath = (folderId: string, root: BookmarkDataType) => {
  const path: BookmarkDataType[] = []
  let folder = folderIndex.get(folderId)
  while (folder) {
    path.push(folder)
    if (folder.id === root.id) return path.reverse()
    folder = folder.parentId ? folderIndex.get(folder.parentId) : undefined
  }
  return [root]
}

const loadSpeedDials = async (folderId?: string, recordNavigation = false) => {
  const previousFolderId = currentFolder()?.id
  const nextTree = await getFolderSnapshot()
  const requestedFolderId = folderId ?? currentFolder()?.id ?? nextTree.id
  const nextPath = getFolderPath(requestedFolderId, nextTree)
  const nextFolder = nextPath.at(-1) ?? nextTree
  // The drag-and-drop store mutates its objects; keep the cached tree immutable.
  const children = (nextFolder.children ?? []).map(
    ({ children, ...item }) => item
  )

  // Publish a complete view at once: old items must never use the new
  // folder's columns or appear underneath its breadcrumb while loading.
  batch(() => {
    setCurrentFolder(nextFolder)
    setFolderPath(nextPath)
    setFolderTree(nextTree)
    setSpeedDials(reconcile(children, { key: "id" }))
  })

  const resolvedFolderId = currentFolder()?.id
  if (
    resolvedFolderId &&
    previousFolderId !== resolvedFolderId &&
    (await rememberLastFolder.getValue())
  ) {
    await lastOpenedFolderId.setValue(resolvedFolderId)
  }
  const state = {
    ...window.history.state,
    speedDialsFolderId: resolvedFolderId,
  }
  if (previousFolderId !== resolvedFolderId && previousFolderId) {
    window.scrollTo(0, 0)
  }
  if (recordNavigation && previousFolderId !== resolvedFolderId) {
    window.history.pushState({ ...state, scroll: [0, 0] }, "")
  } else if (
    !window.history.state?.speedDialsFolderId ||
    window.history.state.speedDialsFolderId === (folderId ?? previousFolderId)
  ) {
    // Seed the initial entry and repair entries whose folder was deleted.
    window.history.replaceState(state, "")
  }
}

// Keep rapid navigation and bookmark refreshes in order.
let folderLoadQueue: Promise<void> = Promise.resolve()
const getSpeedDials = (folderId?: string, recordNavigation = false) => {
  const load = folderLoadQueue.then(() =>
    loadSpeedDials(folderId, recordNavigation)
  )
  folderLoadQueue = load.catch(() => {})
  return load
}

const openFolder = async (folder: BookmarkDataType) => {
  if (folder.url) return
  await navigateToFolder(folder.id)
}

const navigateToFolder = async (folderId: string) => {
  window.history.replaceState(
    { ...window.history.state, scroll: [scrollX, scrollY] },
    ""
  )
  await getSpeedDials(folderId, true)
}

const navigateToParentFolder = async () => {
  const path = folderPath()
  const parent = path.at(-2)
  if (parent) await navigateToFolder(parent.id)
}

const bookmarkRefresh = createRefreshScheduler(
  () => getSpeedDials(),
  (error) => console.error("Unable to refresh speed dials", error)
)
const handleBookmarkChange = () => {
  treeVersion++
  bookmarkRefresh.request()
}
const handleImportBegan = () => bookmarkRefresh.pause()
const handleImportEnded = () => {
  handleBookmarkChange()
  bookmarkRefresh.resume()
}

const bookmarkEventListeners = () => {
  BOOKMARK_EVENTS.forEach((event) =>
    browser.bookmarks[event].addListener(handleBookmarkChange)
  )
  if (import.meta.env.BROWSER !== "firefox") {
    browser.bookmarks.onImportBegan.addListener(handleImportBegan)
    browser.bookmarks.onImportEnded.addListener(handleImportEnded)
  }
}

const removeBookmarkEventListeners = () => {
  BOOKMARK_EVENTS.forEach((event) =>
    browser.bookmarks[event].removeListener(handleBookmarkChange)
  )
  if (import.meta.env.BROWSER !== "firefox") {
    browser.bookmarks.onImportBegan.removeListener(handleImportBegan)
    browser.bookmarks.onImportEnded.removeListener(handleImportEnded)
  }
  bookmarkRefresh.dispose()
}

const addNewSpeedDial = async (values: SpeedDialValues) => {
  const root = defaultSpeedDialsFolder()
  if (!root) throw new Error("Missing speed dials folder")
  const parentId = values.parentId ?? currentFolder()?.id ?? root.id
  await checkDestination(parentId, root)
  const created = await browser.bookmarks.create({
    parentId,
    title: values.title!.trim(),
    ...(values.url ? { url: values.url } : {}),
  })
  if (!values.url && values.icon && values.icon !== DEFAULT_FOLDER_ICON) {
    // Never prompt the user to retry a successful bookmark creation.
    await setFolderIcon(created.id, values.icon).catch(() =>
      setNotice("Bookmarks saved. Some folder settings couldn’t be saved.")
    )
  }
}

const editSpeedDial = async (values: SpeedDialValues) => {
  const root = defaultSpeedDialsFolder()
  if (!root) throw new Error("Missing speed dials folder")
  const current = await checkedItem(values.id!, root)
  const destination = values.parentId
  const moving = destination && current.parentId !== destination
  if (moving) await checkDestination(destination, root)
  await browser.bookmarks.update(current.id, {
    title: values.title!.trim(),
    ...(values.url ? { url: values.url } : {}),
  })
  if (moving)
    await browser.bookmarks.move(current.id, { parentId: destination })
  if (!values.url) await setFolderIcon(current.id, values.icon)
}

type Metadata = Map<string, { icon: string; columns?: number }>
function captureMetadata(
  node: BookmarkDataType,
  metadata: Metadata = new Map()
) {
  if (isFolder(node)) {
    metadata.set(node.id, {
      icon: getFolderIcon(node.id),
      columns: getFolderColumns(node.id),
    })
    for (const child of node.children ?? []) captureMetadata(child, metadata)
  }
  return metadata
}

const deleteSpeedDial = async (values: SpeedDialValues) => {
  const root = defaultSpeedDialsFolder()
  if (!root) throw new Error("Missing speed dials folder")
  const item = await checkedItem(values.id!, root)
  const snapshot = item.url
    ? item
    : (await browser.bookmarks.getSubTree(item.id))[0]
  if (!snapshot) throw new Error("Missing bookmark")
  if (snapshot.parentId !== item.parentId || root !== defaultSpeedDialsFolder())
    throw new Error("Folder changed")
  const metadata = captureMetadata(snapshot)
  if (item.url) await browser.bookmarks.remove(item.id)
  else await browser.bookmarks.removeTree(item.id)
  if (root === defaultSpeedDialsFolder())
    setUndoEntry({ snapshot, metadata, rootId: root.id })
  const ids = [...metadata.keys()]
  if (ids.length)
    await Promise.all([removeFolderIcons(ids), removeFolderLayouts(ids)]).catch(
      () =>
        setNotice("Bookmarks saved. Some folder settings couldn’t be saved.")
    )
}

// Create in sibling order. Only roll back nodes created by this operation.
// A metadata write failure must never remove a successfully restored bookmark.
async function copyBookmarkTree(
  source: BookmarkDataType,
  parentId: string,
  metadata: Metadata,
  title: string,
  index?: number
) {
  const mapped = new Map<string, string>()
  const createdItems: BookmarkDataType[] = []
  const copy = async (item: BookmarkDataType, parent: string) => {
    const created = await browser.bookmarks.create({
      parentId: parent,
      title: item === source ? title : item.title,
      ...(item === source && index != null ? { index } : {}),
      ...(item.url ? { url: item.url } : {}),
      ...(isSeparator(item) ? { type: "separator" as const } : {}),
    })
    createdItems.push(created)
    if (isFolder(item)) mapped.set(item.id, created.id)
    for (const child of item.children ?? []) await copy(child, created.id)
  }
  try {
    await copy(source, parentId)
  } catch (error) {
    // External edits can arrive while a long copy is running. Work from
    // leaves to root and use non-recursive removal, which rejects folders
    // containing another tab's bookmarks. Leave moved or edited items alone.
    for (const item of createdItems.reverse()) {
      try {
        const [current] = await browser.bookmarks.get(item.id)
        if (
          current &&
          current.parentId === item.parentId &&
          current.title === item.title &&
          current.url === item.url
        )
          await browser.bookmarks.remove(item.id)
      } catch {
        // Already gone, no longer writable, or no longer empty.
      }
    }
    throw error
  }
  try {
    for (const [oldId, newId] of mapped) {
      const settings = metadata.get(oldId)
      if (settings && settings.icon !== DEFAULT_FOLDER_ICON)
        await setFolderIcon(newId, settings.icon)
      if (settings?.columns) await setFolderColumns(newId, settings.columns)
    }
  } catch {
    setNotice("Bookmarks saved. Some folder settings couldn’t be saved.")
  }
}

const undoDeletion = async () => {
  const entry = undoEntry()
  if (!entry || restoring()) return
  setRestoring(true)
  bookmarkRefresh.pause()
  try {
    const root = defaultSpeedDialsFolder()
    if (!root) throw new Error("Missing speed dials folder")
    const { snapshot, metadata } = entry
    if (root.id !== entry.rootId || !snapshot.parentId)
      throw new Error("Changed source")
    await requireDescendant(snapshot.parentId, root.id)
    const siblings = await browser.bookmarks.getChildren(snapshot.parentId)
    await copyBookmarkTree(
      snapshot,
      snapshot.parentId,
      metadata,
      snapshot.title,
      Math.min(snapshot.index ?? siblings.length, siblings.length)
    )
    if (undoEntry() === entry) setUndoEntry()
    if (
      notice() ===
      "Couldn’t restore the item. Check the original folder and try again."
    )
      setNotice("")
  } catch {
    setNotice(
      "Couldn’t restore the item. Check the original folder and try again."
    )
  } finally {
    setRestoring(false)
    bookmarkRefresh.resume()
  }
}

const duplicateSpeedDial = async (values?: Partial<BookmarkDataType>) => {
  if (!values?.id || !values.title) return

  const root = await getDefaultSpeedDialsFolder()
  const destinationId = values.parentId ?? currentFolder()?.id ?? root.id

  bookmarkRefresh.pause()
  try {
    const [source] = await browser.bookmarks.getSubTree(values.id)
    if (source) {
      await copyBookmarkTree(
        source,
        destinationId,
        captureMetadata(source),
        `${source.title} (copy)`
      )
    }
  } catch (error) {
    console.error("Unable to duplicate speed dial", error)
  } finally {
    bookmarkRefresh.resume()
  }
}

const [notice, setNotice] = createSignal("")
const [undoEntry, setUndoEntry] = createSignal<{
  snapshot: BookmarkDataType
  metadata: Metadata
  rootId: string
}>()
const [restoring, setRestoring] = createSignal(false)

async function checkedItem(id: string, root: BookmarkDataType) {
  if (id === root.id) throw new Error("Cannot modify Home")
  const [node] = await browser.bookmarks.get(id)
  if (
    !node ||
    !node.parentId ||
    !isWritable(node) ||
    node.folderType ||
    (isFolder(node) && node.title === DEFAULT_SPEED_DIALS_FOLDER_NAME)
  )
    throw new Error("Protected item")
  await requireDescendant(node.parentId, root.id)
  return node
}

async function checkDestination(id: string, root: BookmarkDataType) {
  if (!folderIndex.has(id)) throw new Error("Missing destination")
  await requireDescendant(id, root.id)
}

const moveSpeedDial = async (
  item: BookmarkDataType,
  destination: { index?: number; parentId?: string }
) => {
  try {
    const root = defaultSpeedDialsFolder()
    if (!root) throw new Error("Missing speed dials folder")
    const current = await checkedItem(item.id, root)
    if (current.parentId !== item.parentId) throw new Error("Moved item")
    if (destination.parentId) await checkDestination(destination.parentId, root)
    await browser.bookmarks.move(item.id, destination)
  } catch {
    setNotice("Couldn’t move the item.")
    handleBookmarkChange()
  }
}

createEffect(() => {
  history.scrollRestoration = "manual"
  const savedFolderId = window.history.state?.speedDialsFolderId
  const loadInitialFolder = async () => {
    const persistedFolderId = (await rememberLastFolder.getValue())
      ? await lastOpenedFolderId.getValue()
      : undefined
    await getSpeedDials(
      typeof savedFolderId === "string"
        ? savedFolderId
        : (persistedFolderId ?? undefined)
    )
  }
  void loadInitialFolder()
    .catch((error) => {
      console.error("Unable to load speed dials", error)
    })
    .finally(() => {
      setIsSpeedDialsLoaded(true)
    })
  bookmarkEventListeners()
  onCleanup(removeBookmarkEventListeners)
  onCleanup(
    rememberLastFolder.watch((enabled) => {
      const folderId = currentFolder()?.id
      const update =
        enabled && folderId
          ? lastOpenedFolderId.setValue(folderId)
          : lastOpenedFolderId.removeValue()
      void update.catch((error) =>
        console.error("Unable to save last opened folder", error)
      )
    })
  )

  const handleHistoryNavigation = (event: PopStateEvent) => {
    const folderId = event.state?.speedDialsFolderId
    void getSpeedDials(typeof folderId === "string" ? folderId : undefined)
      .then(() =>
        window.scrollTo(
          event.state?.scroll?.[0] ?? 0,
          event.state?.scroll?.[1] ?? 0
        )
      )
      .catch((error) =>
        console.error("Unable to navigate folder history", error)
      )
  }
  window.addEventListener("popstate", handleHistoryNavigation)
  onCleanup(() =>
    window.removeEventListener("popstate", handleHistoryNavigation)
  )
})

export {
  notice,
  setNotice,
  undoEntry,
  setUndoEntry,
  restoring,
  undoDeletion,
  speedDials,
  setSpeedDials,
  currentFolder,
  folderPath,
  folderTree,
  hasFolders,
  isSpeedDialsLoaded,
  openFolder,
  navigateToFolder,
  navigateToParentFolder,
  editSpeedDial,
  moveSpeedDial,
  speedDialsGrid,
  addNewSpeedDial,
  deleteSpeedDial,
  duplicateSpeedDial,
}
