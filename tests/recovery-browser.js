// Controlled faults that would be unsafe or hard to provoke on real bookmarks.
async function recovery(page) {
  const base = "http://127.0.0.1:4173/"
  const messages = await (
    await page.request.get(base + "_locales/en/messages.json")
  ).json()
  await page.addInitScript((data) => (window.__messages = data), messages)
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
  await page.addInitScript(() => {
    const f = __fixture
    f.tree.children = [
      f.tree.children[0],
      f.tree.children.at(-1),
      f.tree.children[1],
    ]
    f.tree.children.forEach((item, index) => (item.index = index))
    f.tree.children[0].title =
      "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC"
    f.tree.parentId = "0"
    f.tree.index = 0
    f.root.children.push({
      id: "outer",
      parentId: "0",
      title: "Outside",
      children: [],
    })
    f.storage.set({
      folderIcons: { folder: "Star" },
      folderLayouts: { folder: { columns: 7 } },
    })
  })
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.goto(base + "newtab.html")
  const button = (name) => page.getByRole("button", { name, exact: true })
  const click = (name) => button(name).click()
  const action = async (name, op) => {
    await click("Actions for " + name)
    await page.getByRole("menuitem", { name: op, exact: true }).click()
  }
  const check = (value, msg) => {
    if (!value) throw Error(msg)
  }
  const original = await page.evaluate(() => JSON.stringify(__fixture.tree))
  const unchanged = async () =>
    check(
      await page.evaluate(
        (before) => JSON.stringify(__fixture.tree) === before,
        original
      ),
      "original tree changed"
    )
  const fault = (op, n = 1) =>
    page.evaluate(
      ({ op, n }) => {
        const api = op === "set" ? __fixture.storage : __fixture.bookmarks
        const method = api[op]
        api[op] = async (...args) => {
          if (--n === 0) {
            api[op] = method
            throw Error("intentional " + op + " fault")
          }
          return method(...args)
        }
      },
      { op, n }
    )
  // Blur validation must not move Cancel between mouse down and mouse up.
  const dialog = page.getByRole("dialog")
  await click("Add a speed dial or folder")
  await page.locator('input[name="title"]:focus').waitFor()
  await click("Cancel")
  await dialog.waitFor({ state: "hidden" })
  await click("Add a speed dial or folder")
  await page.locator('input[name="title"]').fill("Draft")
  await page.locator('input[name="url"]').fill("invalid address")
  await click("Cancel")
  await dialog.waitFor({ state: "hidden" })
  await unchanged()

  // The empty name field must not shift the type switch on the first click.
  const desktop = page.viewportSize()
  await page.setViewportSize({ width: 320, height: 800 })
  await click("Add a speed dial or folder")
  await page.locator('input[name="title"]:focus').waitFor()
  await click("Folder")
  await page
    .locator("#folder-icon-search")
    .fill("InternationalProjectManagementAndDocumentation")
  const checkDialogWidth = async () =>
    check(
      await dialog
        .locator("[data-slot=scroll-area-viewport]")
        .first()
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "dialog requires horizontal scrolling"
    )
  await checkDialogWidth()
  await page.locator("[name=title]").fill("Documents")
  await page.setViewportSize({ width: 360, height: 490 })
  await fault("create")
  await click("Add folder")
  const saveError = dialog.getByRole("alert")
  await saveError.waitFor()
  check(
    await saveError.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const footer = document.querySelector("[data-slot=dialog-footer]")
      return (
        rect.top >= 0 &&
        rect.bottom <= footer.getBoundingClientRect().top + 1 &&
        rect.bottom <= innerHeight &&
        document
          .elementFromPoint(rect.left + 8, rect.top + rect.height / 2)
          ?.closest("[role=alert]") === el
      )
    }),
    "save error hidden in a short dialog"
  )
  await click("Cancel")
  await dialog.waitFor({ state: "hidden" })
  await page.setViewportSize(desktop)
  await unchanged()

  // Fail while reading options. Retry must still show all available choices.
  await click("Open settings")
  const language = page.getByRole("combobox", { name: "Language" })
  await fault("set")
  await language.click()
  await page.getByRole("option", { name: "Deutsch", exact: true }).click()
  await page.getByText(messages.languageError.message).waitFor()
  check(
    (await language.innerText()) === messages.browserLanguage.message,
    "failed language change persisted"
  )
  await language.click()
  await page.getByRole("option", { name: "Deutsch", exact: true }).click()
  await page.waitForFunction(() => document.documentElement.lang === "de")
  await dialog.getByRole("combobox").click()
  await page.locator('[role="option"][data-value="auto"]').click()
  await page.waitForFunction(() => document.documentElement.lang === "en")
  await page
    .getByText(messages.languageError.message)
    .waitFor({ state: "hidden" })
  await fault("getTree")
  await click("Choose folder")
  await page.getByText(/Couldn’t select/).waitFor()
  check(
    (await button("Choose folder").getAttribute("aria-describedby"))?.includes(
      "home-folder-error"
    ),
    "home folder error not associated with the picker"
  )
  await click("Choose folder")
  const select = page.getByRole("tree", { name: "Home folder", exact: true })
  await select.waitFor()
  await page.evaluate(() => __fixture.bookmarks.removeTree("outer"))
  await select.locator('[data-folder-id="outer"]').click()
  await page.getByText(/Couldn’t select/).waitFor()
  await page.getByRole("tab", { name: "Layout", exact: true }).click()
  const columns = page.getByRole("spinbutton")
  await columns.waitFor()
  await fault("set")
  await columns.press("ArrowUp")
  await page.getByText(/save the layout/).waitFor()
  check(
    (await columns.getAttribute("aria-describedby")) === "columns-error",
    "layout error not associated with Columns"
  )
  await click("Close settings")
  await unchanged()
  // A denied delete must keep the confirmation open and preserve the tree.
  await action("Work", "Delete")
  await fault("removeTree")
  await click("Delete folder")
  await page.getByText(/Couldn’t delete/).waitFor()
  await unchanged()
  await click("Keep folder")
  const toast = page
    .getByRole("status")
    .and(page.locator('[data-slot="toast"]'))
  // Interrupt copy on the first, middle and final bookmark, then try again.
  for (const n of [2, 26, 51]) {
    await fault("create", n)
    await action("Work", "Duplicate")
    await toast.filter({ hasText: /Couldn’t duplicate/ }).waitFor()
    await unchanged()
    const dismiss = toast.getByRole("button", { name: "Close", exact: true })
    if (n === 2) await dismiss.press("Escape")
    else await dismiss.click()
    await toast.waitFor({ state: "hidden" })
  }
  // An independent bookmark manager can add an item to an in-progress copy.
  // It must survive even when the next write in our copy fails.
  await page.evaluate(() => {
    const api = __fixture.bookmarks
    const create = api.create
    let count = 0
    api.create = async (data) => {
      if (++count === 4) {
        api.create = create
        await create({
          parentId: data.parentId,
          title: "From another tab",
          url: "https://external.example/",
        })
        throw Error("interrupted")
      }
      return create(data)
    }
  })
  await action("Work", "Duplicate")
  await toast.filter({ hasText: /Couldn’t duplicate/ }).waitFor()
  check(
    await page.evaluate(() => {
      const folder = __fixture.tree.children.find(
        (n) => n.title === "Work (copy)"
      )
      return (
        folder?.children.length === 1 &&
        folder.children[0].title === "From another tab"
      )
    }),
    "rollback lost an unrelated bookmark or left a partial copy"
  )
  await click("Close")
  await page.evaluate(async () => {
    const folder = __fixture.tree.children.find(
      (n) => n.title === "Work (copy)"
    )
    await __fixture.bookmarks.removeTree(folder.id)
  })
  await unchanged()
  await action("Work", "Delete")
  await click("Delete folder")
  await fault("create", 26)
  await page.setViewportSize({ width: 320, height: 800 })
  await click("Undo")
  const undoError = toast.getByText(/Couldn’t restore/)
  await undoError.waitFor()
  check(
    await undoError.evaluate((el) => el.scrollWidth <= el.clientWidth),
    "undo error truncated"
  )
  // An active toast must follow a language change without losing its action.
  const ar = await (
    await page.request.get(base + "_locales/ar/messages.json")
  ).json()
  await page.evaluate(() => __fixture.storage.set({ language: "ar" }))
  await toast.getByRole("button", { name: ar.undo.message }).waitFor()
  await toast.getByRole("button", { name: ar.close.message }).waitFor()
  check(
    (await toast.innerText()).includes(ar.undoError.message) &&
      (await toast.evaluate((el) => el.scrollWidth <= el.clientWidth)),
    "Arabic restore error missing or clipped"
  )
  await page.evaluate(() => __fixture.storage.remove("language"))
  await undoError.waitFor()
  await page.setViewportSize(desktop)
  check(
    await page.evaluate(() => __fixture.tree.children.length === 2),
    "partial restore left behind"
  )
  await click("Undo")
  await button("Open Work folder").waitFor()
  await button("Undo").waitFor({ state: "hidden" })
  check(
    await page.evaluate(async () => {
      const [before, folder, after] = __fixture.tree.children
      const values = await __fixture.storage.get()
      return (
        before.id === "b0" &&
        after.id === "b1" &&
        folder.children.length === 50 &&
        folder.children.every(
          (child, i) => child.url === "https://example.com/work/" + i
        ) &&
        values.folderLayouts[folder.id].columns === 7 &&
        values.folderIcons[folder.id] === "Star"
      )
    }),
    "wrong order, contents or metadata after failed undo and retry"
  )
  // A second submit while the API is slow must create only one bookmark.
  await click("Add a speed dial or folder")
  await page.locator("[name=title]").fill("Repeat")
  await page.locator("[name=url]").fill("https://example.com/0")
  await button("Add anyway").waitFor()
  await page.evaluate(() => {
    const api = __fixture.bookmarks,
      create = api.create
    api.create = async (data) => {
      await new Promise((resolve) => setTimeout(resolve, 350))
      return create(data)
    }
    const form = document.querySelector("form")
    form.requestSubmit()
    form.requestSubmit()
  })
  await page.getByRole("link", { name: "Open Repeat", exact: true }).waitFor()
  check(
    await page.evaluate(
      () =>
        __fixture.tree.children.filter((n) => n.title === "Repeat").length === 1
    ),
    "double save"
  )
  // Only the newest delete can be recovered. Use the real expiration timer.
  for (const name of ["Repeat", "Bookmark 1"]) {
    await action(name, "Delete")
    await click("Delete speed dial")
    await toast.filter({ hasText: name }).waitFor()
  }
  await click("Undo")
  await page
    .getByRole("link", { name: "Open Bookmark 1", exact: true })
    .waitFor()
  check(
    await page.evaluate(
      () => !__fixture.tree.children.some((n) => n.title === "Repeat")
    ),
    "restored wrong dial"
  )
  await action(
    await page.evaluate(() => __fixture.tree.children[0].title),
    "Delete"
  )
  await checkDialogWidth()
  await click("Delete speed dial")
  await button("Undo").waitFor()
  const start = Date.now()
  await button("Undo").waitFor({ state: "hidden", timeout: 19000 })
  const elapsed = Date.now() - start
  check(elapsed >= 14000, "Undo disappeared early")
  check(!errors.length, errors.join("\n"))
  return {
    elapsed,
    passed:
      "Picker recovery, denied delete, partial copy and restore, retry, double submit, duplicate override, successive deletions, timeout",
  }
}
