import type { MessageKey } from "~/utils/language"
import { browser } from "wxt/browser"
import { hasUrl } from "~/utils/speedDialBookmarks"
import { createMemo, createSignal, createEffect, on } from "solid-js"
import { isUrlValid, normalizeUrl } from "~/utils"
import {
  addNewSpeedDial,
  type BookmarkDataType,
  currentFolder,
  folderTree,
  activeSource,
  isSpeedDialsLoaded,
  loadError,
  DEFAULT_FOLDER_ICON,
  deleteSpeedDial,
  editSpeedDial,
  getFolderIcon,
  type SpeedDialValues,
} from "./"

export type ModalType = { type: keyof typeof MODAL_TYPES }

export type SpeedDialKind = "bookmark" | "folder"

export type ModalDataType = SpeedDialValues & { kind?: SpeedDialKind }

export type ModalField = "title" | "url"
export type ModalValidationErrors = Partial<Record<ModalField, MessageKey>>

export const MODAL_TYPES = {
  ADD: { type: "ADD" },
  EDIT: { type: "EDIT" },
  DELETE: { type: "DELETE" },
} as const

export type ModalTypes = keyof typeof MODAL_TYPES

export const getModalValidationErrors = (
  type?: ModalTypes,
  data?: ModalDataType
): ModalValidationErrors => {
  const errors: ModalValidationErrors = {}

  if (type !== "EDIT" && type !== "ADD") return errors

  if (!data?.title?.trim()) {
    errors.title = data?.kind === "folder" ? "enterFolder" : "enterDial"
  }

  if (data?.kind !== "folder") {
    if (!data?.url?.trim()) {
      errors.url = "enterAddress"
    } else if (!isUrlValid(data.url)) {
      errors.url = "invalidAddress"
    }
  }

  return errors
}

export const isValid = (type?: ModalTypes, data?: ModalDataType) => {
  if (type === "DELETE") {
    return !!data?.id
  }

  if (type !== "EDIT" && type !== "ADD") return false

  const hasRequiredIdentity = type !== "EDIT" || !!data?.id
  return (
    hasRequiredIdentity &&
    !Object.keys(getModalValidationErrors(type, data)).length
  )
}

const [isModalOpen, setIsModalOpen] = createSignal(false)
const [modalType, setModalType] = createSignal<ModalType>()
const [modalData, setModalData] = createSignal<ModalDataType>()
const modalItemKind = createMemo<SpeedDialKind>(
  () => modalData()?.kind ?? "bookmark"
)

const openModal = (type: ModalTypes, data?: BookmarkDataType) => {
  setIsModalOpen(true)
  setModalType(MODAL_TYPES[type])
  setModalData(
    data
      ? {
          ...data,
          parentId: data.parentId ?? currentFolder()?.id,
          kind: data.url ? "bookmark" : "folder",
          ...(!data.url ? { icon: getFolderIcon(data.id) } : {}),
        }
      : { kind: "bookmark", parentId: currentFolder()?.id }
  )
}

const [saving, setSaving] = createSignal(false)
const [saveError, setSaveError] = createSignal<"deleteError" | "saveError">()
const duplicateUrl = createMemo(() => {
  const url = normalizeUrl(modalData()?.url ?? "")
  const root = folderTree()
  return modalType()?.type === "ADD" && !!url && !!root && hasUrl(root, url)
})

const closeModal = () => {
  setSaveError()
  setIsModalOpen(false)
  setModalData()
}

const handleModalDataChange = (e: Event) => {
  const { name, value = "" } = e.target as HTMLInputElement
  setModalData((s) => ({ ...s, [name]: value }))
}

const setModalItemKind = (kind: SpeedDialKind) => {
  setModalData((data) => ({
    ...data,
    kind,
    ...(kind === "folder"
      ? { url: undefined, icon: data?.icon ?? DEFAULT_FOLDER_ICON }
      : {}),
  }))
}

const setModalFolderIcon = (icon: string) => {
  setModalData((data) => ({ ...data, icon }))
}

const setModalParentFolder = (parentId: string) => {
  setModalData((data) => ({ ...data, parentId }))
}

createEffect(on(activeSource, closeModal, { defer: true }))

const pendingKey = location.hash.slice(1)
if (/^save-[0-9a-f-]{36}$/.test(pendingKey)) {
  let consumed = false
  createEffect(() => {
    if (consumed || !isSpeedDialsLoaded() || loadError()) return
    consumed = true
    void browser.storage.session
      .get(pendingKey)
      .then(async (items) => {
        const draft = items[pendingKey] as
          { title: string; url: string; duplicate: boolean } | undefined
        if (!draft) return
        history.replaceState(history.state, "", location.pathname)
        openModal("ADD")
        setModalData({
          title: draft.title,
          url: draft.url,
          parentId: folderTree()?.id,
          kind: "bookmark",
        })
        if (!draft.duplicate) setSaveError("saveError")
        await browser.storage.session.remove(pendingKey)
      })
      .catch(console.error)
  })
}

const handleModalOnSubmit = async () => {
  if (saving()) return
  const type = modalType()?.type
  if (type && isValid(type, modalData())) {
    const data = modalData()
    const values = data?.url
      ? { ...data, url: normalizeUrl(data.url) ?? data.url }
      : data

    if (!values) return
    setSaving(true)
    setSaveError()
    try {
      if (type === "DELETE") await deleteSpeedDial(values)
      else if (type === "EDIT") await editSpeedDial(values)
      else await addNewSpeedDial(values)
      if (modalData() === data) closeModal()
    } catch {
      if (modalData() === data)
        setSaveError(type === "DELETE" ? "deleteError" : "saveError")
    } finally {
      setSaving(false)
    }
  }
}

export {
  saving,
  saveError,
  duplicateUrl,
  modalType,
  modalData,
  modalItemKind,
  openModal,
  closeModal,
  isModalOpen,
  setIsModalOpen,
  handleModalOnSubmit,
  handleModalDataChange,
  setModalItemKind,
  setModalFolderIcon,
  setModalParentFolder,
}
