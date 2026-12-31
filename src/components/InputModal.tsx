import { t } from "~/utils/i18n"
import { FieldHelperText } from "@ark-ui/solid"
import { CircleAlertIcon } from "lucide-solid"
import { createEffect, createSignal, lazy, Show, Suspense } from "solid-js"
import { Button } from "~/components/ui/button"
import { Dialog } from "~/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldRequiredIndicator,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { Text } from "~/components/ui/text"
import {
  type ModalValidationErrors,
  saving,
  saveError,
  duplicateUrl,
  closeModal,
  folderTree,
  getModalValidationErrors,
  handleModalDataChange,
  handleModalOnSubmit,
  hasFolders,
  isModalOpen,
  modalData,
  modalItemKind,
  modalType,
  setModalFolderIcon,
  setModalItemKind,
  setModalParentFolder,
  setIsModalOpen,
} from "~/stores"
import { FolderSelector } from "./FolderSelector"
import { InlineError } from "./InlineError"
const IconSelector = lazy(() => import("./IconSelector"))

export const InputModal = () => {
  let titleInputRef: HTMLInputElement | undefined
  let urlInputRef: HTMLInputElement | undefined
  let cancelButtonRef: HTMLButtonElement | undefined
  const [errors, setErrors] = createSignal<ModalValidationErrors>({})

  createEffect(() => {
    if (isModalOpen()) setErrors({})
  })

  const validateField = (field: "title" | "url") => {
    const nextError = getModalValidationErrors(modalType()?.type, modalData())[
      field
    ]
    setErrors((current) => ({ ...current, [field]: nextError }))
    return !nextError
  }

  const handleInput = (event: Event) => {
    handleModalDataChange(event)

    const field = (event.currentTarget as HTMLInputElement).name
    if ((field === "title" || field === "url") && errors()[field]) {
      validateField(field)
    }
  }

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault()

    const nextErrors = getModalValidationErrors(modalType()?.type, modalData())
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length) {
      if (nextErrors.title) titleInputRef?.focus()
      else if (nextErrors.url) urlInputRef?.focus()
      return
    }

    handleModalOnSubmit()
  }

  const folder = () => modalItemKind() === "folder"
  // Avoid blur validation moving the selected button before the click lands.
  const keepFieldFocus = (event: MouseEvent) => {
    if (event.button === 0) event.preventDefault()
  }
  const modalTitle = () => {
    if (modalType()?.type === "ADD") return t("addItem")
    if (modalType()?.type === "DELETE")
      return folder() ? t("deleteFolder") : t("deleteDial")
    return folder() ? t("editFolder") : t("editDial")
  }
  const modalDescription = () => {
    if (modalType()?.type === "ADD") return t("addHint")
    if (modalType()?.type === "DELETE") return t("deleteHint")
    return folder() ? t("editFolderHint") : t("editDialHint")
  }
  const submitLabel = () => {
    if (modalType()?.type === "DELETE") return modalTitle()
    if (modalType()?.type === "EDIT") return t("saveChanges")
    if (duplicateUrl()) return t("addAnyway")
    return folder() ? t("addFolder") : t("addDial")
  }
  const cancelLabel = () => {
    if (modalType()?.type === "DELETE")
      return folder() ? t("keepFolder") : t("keepDial")
    return modalType()?.type === "EDIT" ? t("discard") : t("cancel")
  }

  return (
    <Dialog
      open={isModalOpen()}
      initialFocusEl={() =>
        (modalType()?.type === "DELETE" ? cancelButtonRef : titleInputRef) ??
        null
      }
      onOpenChange={(e) => {
        if (!saving()) setIsModalOpen(e.open)
      }}
      onExitComplete={closeModal}
    >
      <Dialog.Content class="[&_[data-slot=scroll-area-content]]:min-w-0!">
        <Dialog.Header title={modalTitle()} description={modalDescription()} />

        <form class="contents" noValidate onSubmit={handleSubmit}>
          <Dialog.Body class={saveError() ? "pb-0" : undefined}>
            <fieldset disabled={saving()} class="min-w-0">
              <div class="flex flex-col gap-4">
                {modalType()?.type === "DELETE" ? (
                  <Text size="lg" class="wrap-anywhere">
                    {t(
                      folder() ? "confirmFolder" : "confirmDial",
                      modalData()?.title ?? ""
                    )}
                  </Text>
                ) : (
                  <>
                    <Show when={modalType()?.type === "ADD"}>
                      <div class="flex w-full flex-col items-stretch gap-2">
                        <div
                          class="flex w-full items-center gap-2"
                          role="group"
                          aria-label={t("itemType")}
                          onMouseDown={keepFieldFocus}
                        >
                          <Button
                            type="button"
                            class="min-w-0 flex-1"
                            aria-pressed={modalItemKind() === "bookmark"}
                            variant={
                              modalItemKind() === "bookmark"
                                ? "default"
                                : "outline"
                            }
                            onClick={() => {
                              setModalItemKind("bookmark")
                              setErrors({})
                            }}
                          >
                            {t("dial")}
                          </Button>
                          <Button
                            type="button"
                            class="min-w-0 flex-1"
                            aria-pressed={modalItemKind() === "folder"}
                            variant={
                              modalItemKind() === "folder"
                                ? "default"
                                : "outline"
                            }
                            onClick={() => {
                              setModalItemKind("folder")
                              setErrors({})
                            }}
                          >
                            {t("folder")}
                          </Button>
                        </div>
                      </div>
                    </Show>

                    <FieldGroup>
                      <Field required invalid={!!errors().title}>
                        <FieldLabel>
                          {modalItemKind() === "folder"
                            ? t("folderName")
                            : t("dialName")}
                          <FieldRequiredIndicator />
                        </FieldLabel>
                        <Input
                          ref={(element) => (titleInputRef = element)}
                          name="title"
                          inputMode="text"
                          type="text"
                          value={modalData()?.title || ""}
                          onInput={handleInput}
                          onBlur={() => validateField("title")}
                        />
                        <Show when={errors().title}>
                          {(error) => <FieldError>{t(error())}</FieldError>}
                        </Show>
                      </Field>
                      <Show when={modalItemKind() === "bookmark"}>
                        <Field required invalid={!!errors().url}>
                          <FieldLabel>
                            {t("webAddress")}
                            <FieldRequiredIndicator />
                          </FieldLabel>
                          <Input
                            ref={(element) => (urlInputRef = element)}
                            name="url"
                            inputMode="url"
                            dir="ltr"
                            type="url"
                            placeholder="https://example.com"
                            value={modalData()?.url || ""}
                            onInput={handleInput}
                            onBlur={() => validateField("url")}
                          />
                          <Show when={errors().url}>
                            {(error) => <FieldError>{t(error())}</FieldError>}
                          </Show>
                          <Show when={duplicateUrl()}>
                            <FieldHelperText
                              role="status"
                              class="flex items-start gap-1.5 text-sm leading-5 text-warning-foreground"
                            >
                              <CircleAlertIcon
                                class="mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                              />
                              {t("duplicateWarning")}
                            </FieldHelperText>
                          </Show>
                        </Field>
                      </Show>
                      <Show
                        when={
                          modalItemKind() === "bookmark" && hasFolders()
                            ? folderTree()
                            : undefined
                        }
                      >
                        {(root) => (
                          <FolderSelector
                            root={root()}
                            value={modalData()?.parentId}
                            onChange={setModalParentFolder}
                          />
                        )}
                      </Show>
                      <Show when={modalItemKind() === "folder"}>
                        <Suspense>
                          <IconSelector
                            value={modalData()?.icon}
                            onChange={setModalFolderIcon}
                          />
                        </Suspense>
                      </Show>
                    </FieldGroup>
                  </>
                )}
              </div>
            </fieldset>
          </Dialog.Body>

          <Show when={saveError()}>
            {(error) => (
              <InlineError class="max-h-[30svh] shrink-0 overflow-y-auto px-(--space) pt-3 pb-4">
                {t(error())}
              </InlineError>
            )}
          </Show>
          <Dialog.Footer>
            <Dialog.Close
              asChild={(closeProps) => (
                <Button
                  {...closeProps()}
                  ref={(element) => (cancelButtonRef = element)}
                  onMouseDown={keepFieldFocus}
                  disabled={saving()}
                  variant="outline"
                >
                  {cancelLabel()}
                </Button>
              )}
            />
            <Button
              type="submit"
              disabled={saving()}
              variant={
                modalType()?.type === "DELETE" ? "destructive" : "default"
              }
            >
              {submitLabel()}
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  )
}
