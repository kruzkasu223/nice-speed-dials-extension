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
  sourceFolderId,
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

const [activeSource, setActiveSource] = createSignal<string | null>(null)
const [loadError, setLoadError] = createSignal(false)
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
  const source = activeSource()
  const cachedFolder = defaultSpeedDialsFolder()

  if (cachedFolder) {
    try {
      const [folder] = await browser.bookmarks.get(cachedFolder.id)
      if (folder && isFolder(folder) && isWritable(folder)) return folder
    } catch {
      setDefaultSpeedDialsFolder(undefined)
    }
  }

  const folder = await findOrCreateSpeedDialsFolder(source)
  if (source !== activeSource()) throw new Error("Source changed")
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
    if (!isFolder(node)) continue
    if (node.children)
      node.children = node.children.filter((child) => !isSeparator(child))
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
  const source = activeSource()
  const nextTree = await getFolderSnapshot()
  if (source !== activeSource()) return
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
    setLoadError(false)
    setCurrentFolder(nextFolder)
    setFolderPath(nextPath)
    setFolderTree(nextTree)
    setSpeedDials(reconcile(children, { key: "id" }))
  })

  const resolvedFolderId = currentFolder()?.id
  if (
    resolvedFolderId &&
    previousFolderId !== resolvedFolderId &&
    (await rememberLastFolder.getValue()) &&
    source === activeSource()
  ) {
    await lastOpenedFolderId.setValue(resolvedFolderId)
  }
  if (source !== activeSource()) return
  const state = {
    ...window.history.state,
    speedDialsFolderId: resolvedFolderId,
    speedDialsSource: source,
  }
  if (previousFolderId !== resolvedFolderId && previousFolderId) {
    window.scrollTo(0, 0)
  }
  if (recordNavigation && previousFolderId !== resolvedFolderId) {
    window.history.pushState({ ...state, scroll: [0, 0] }, "")
  } else if (
    !previousFolderId ||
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
  const source = activeSource()
  const load = folderLoadQueue.then(async () => {
    if (source !== activeSource()) return
    try {
      await loadSpeedDials(folderId, recordNavigation)
    } catch (error) {
      if (source === activeSource()) throw error
    }
  })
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
  await getSpeedDials(folderId, true).catch(reportLoadError)
}

const navigateToParentFolder = async () => {
  const path = folderPath()
  const parent = path.at(-2)
  if (parent) await navigateToFolder(parent.id)
}

const reportLoadError = (error: unknown) => {
  console.error("Unable to load speed dials", error)
  setLoadError(true)
}
const bookmarkRefresh = createRefreshScheduler(
  () => getSpeedDials(),
  reportLoadError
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

const [notice, setNotice] = createSignal("")
const [undoEntry, setUndoEntry] = createSignal<{
  snapshot: BookmarkDataType
  metadata: Metadata
  rootId: string
}>()
const [restoring, setRestoring] = createSignal(false)

const requireRoot = async () => {
  const root = defaultSpeedDialsFolder()
  const source = activeSource()
  if (
    !root ||
    loadError() ||
    (await sourceFolderId.getValue()) !== source ||
    root !== defaultSpeedDialsFolder() ||
    (source && root.id !== source)
  ) {
    throw new Error("Source changed")
  }
  return root
}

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

const addNewSpeedDial = async (values: SpeedDialValues) => {
  const root = await requireRoot()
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
  const root = await requireRoot()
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

// The chosen Home may be an ancestor of the original v8 folder.
function checkProtectedTree(node: BookmarkDataType) {
  if (!isFolder(node)) return
  if (node.title === DEFAULT_SPEED_DIALS_FOLDER_NAME || !isWritable(node))
    throw new Error("Protected folder")
  node.children?.forEach(checkProtectedTree)
}

const deleteSpeedDial = async (values: SpeedDialValues) => {
  const root = await requireRoot()
  const item = await checkedItem(values.id!, root)
  const snapshot = item.url
    ? item
    : (await browser.bookmarks.getSubTree(item.id))[0]
  if (!snapshot) throw new Error("Missing bookmark")
  if (snapshot.parentId !== item.parentId || root !== defaultSpeedDialsFolder())
    throw new Error("Folder changed")
  checkProtectedTree(snapshot)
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
    const root = await requireRoot()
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

  bookmarkRefresh.pause()
  try {
    const root = await requireRoot()
    const item = await checkedItem(values.id, root)
    const [source] = await browser.bookmarks.getSubTree(item.id)
    if (!source) throw new Error("Missing bookmark")
    checkProtectedTree(source)
    await copyBookmarkTree(
      source,
      item.parentId!,
      captureMetadata(source),
      `${source.title} (copy)`
    )
  } catch (error) {
    console.error("Unable to duplicate speed dial", error)
  } finally {
    bookmarkRefresh.resume()
  }
}

const moveSpeedDial = async (
  item: BookmarkDataType,
  destination: { index?: number; parentId?: string }
) => {
  try {
    const root = await requireRoot()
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
  let switched = false
  onCleanup(
    sourceFolderId.watch((id) => {
      if (id === activeSource() && folderTree()) return
      switched = true
      setActiveSource(id ?? null)
      treeVersion++
      setDefaultSpeedDialsFolder()
      setFolderTree()
      setCurrentFolder()
      setFolderPath([])
      setSpeedDials(reconcile([]))
      setUndoEntry()
      setNotice("")
      setLoadError(false)
      setIsSpeedDialsLoaded(false)
      window.scrollTo(0, 0)
      void getSpeedDials(id ?? "")
        .catch(reportLoadError)
        .finally(() => {
          if (activeSource() === (id ?? null)) setIsSpeedDialsLoaded(true)
        })
    })
  )
  const loadInitialFolder = async () => {
    const id = await sourceFolderId.getValue()
    if (switched) return
    setActiveSource(id)
    const savedFolderId =
      (history.state?.speedDialsSource ?? null) === id
        ? history.state?.speedDialsFolderId
        : null
    const persistedFolderId = (await rememberLastFolder.getValue())
      ? await lastOpenedFolderId.getValue()
      : undefined
    if (switched) return
    await getSpeedDials(
      typeof savedFolderId === "string"
        ? savedFolderId
        : (persistedFolderId ?? undefined)
    )
  }
  void loadInitialFolder()
    .catch(reportLoadError)
    .finally(() => {
      if (!switched) setIsSpeedDialsLoaded(true)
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
    const folderId =
      (event.state?.speedDialsSource ?? null) === activeSource()
        ? event.state?.speedDialsFolderId
        : ""
    void getSpeedDials(typeof folderId === "string" ? folderId : undefined)
      .then(() =>
        window.scrollTo(
          event.state?.scroll?.[0] ?? 0,
          event.state?.scroll?.[1] ?? 0
        )
      )
      .catch(reportLoadError)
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
  activeSource,
  loadError,
  handleBookmarkChange,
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
