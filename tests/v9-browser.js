// Serve the production build at 4173. Only the isolated bookmark fixture is used.
async function v9(page) {
  const base = "http://127.0.0.1:4173/"
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const check = (ok, msg) => {
    if (!ok) throw new Error(msg)
  }
  const button = (name) => page.getByRole("button", { name, exact: true })
  const wait = async (name) => button(name).waitFor()
  const click = async (name) => button(name).click()
  const set = (values) =>
    page.evaluate((data) => __fixture.storage.set(data), values)
  const key = (k) => page.keyboard.press(k)
  const settings = () => click("Open settings")
  const close = () => click("Close settings")
  const action = async (name, op) => {
    await click("Actions for " + name)
    await page.getByRole("menuitem", { name: op, exact: true }).click()
  }
  const link = (name) =>
    page.getByRole("link", { name: "Open " + name, exact: true })
  const title = page.locator('input[name="title"]')
  const address = page.locator('input[name="url"]')
  page.setDefaultTimeout(4500)
  await page.setViewportSize({ width: 900, height: 600 })
  await page.goto(base + "newtab.html")
  await wait("Open Work folder")
  await set({ responsiveGrid: true, gridColumns: 20 })
  await page.waitForFunction(() => document.documentElement.scrollWidth <= 900)
  await click("Open Work folder")
  await page.waitForFunction(() => scrollY === 0)
  await page.evaluate(() => scrollTo(0, 999))
  check((await button("Home").boundingBox()).y >= 0, "lost breadcrumb")
  await key("Escape")
  await wait("Open Work folder")
  await set({ foldersFirst: true })
  await page.waitForFunction(
    () =>
      document
        .querySelector("[data-dial-action]")
        .getAttribute("aria-label") === "Open Work folder"
  )
  await button("Open Work folder").focus()
  await key("ArrowRight")
  check(
    await link("Bookmark 0").evaluate((el) => document.activeElement === el),
    "arrows"
  )
  // Ctrl/Command+A, Alt+Left, IME input and editable content belong to the browser.
  check(
    await page.evaluate(() => {
      const press = (target, init) =>
        target.dispatchEvent(
          new KeyboardEvent("keydown", {
            bubbles: true,
            cancelable: true,
            ...init,
          })
        )
      const editable = document.createElement("div")
      editable.contentEditable = "true"
      document.body.append(editable)
      const ignored =
        press(editable, { key: "/" }) &&
        [
          { key: "a", ctrlKey: true },
          { key: "a", metaKey: true },
          { key: "a", shiftKey: true },
          { key: "ArrowLeft", altKey: true },
          { key: "/", ctrlKey: true },
          { key: "a", isComposing: true },
        ].every((init) => press(document.activeElement, init))
      editable.remove()
      return ignored
    }),
    "intercepted browser shortcut or typing"
  )
  await page.evaluate(() =>
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "/",
        code: "Digit7",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      })
    )
  )
  const search = page.getByRole("combobox")
  await search.waitFor()
  await key("a")
  check((await search.inputValue()) === "a", "intercepted search typing")
  await key("Escape")
  await search.waitFor({ state: "hidden" })
  await key("/")
  await search.fill("work/47")
  await page.getByRole("option").filter({ hasText: "Work 47" }).waitFor()
  await search.fill("not-found")
  await page.getByText("No matches").waitFor()
  await search.fill("work")
  await key("Enter")
  await wait("Home")
  await key("Escape")
  await wait("Open Work folder")
  await set({ showSearch: false })
  await key("/")
  check(!(await search.count()), "search disabled")
  await key("a")
  await title.fill("New")
  await address.fill("example.com/1")
  await wait("Add anyway")
  await address.fill("example.org/new")
  await page.evaluate(() => {
    const b = __fixture.bookmarks
    const create = b.create
    b.create = async (data) => {
      b.create = create
      throw new Error("intentional")
    }
  })
  await click("Add speed dial")
  await page.getByText(/Couldn’t save/).waitFor()
  check((await title.inputValue()) === "New", "lost data")
  await click("Add speed dial")
  await link("New").waitFor()
  await action("New", "Delete")
  await click("Delete speed dial")
  await click("Undo")
  await link("New").waitFor()
  await set({
    folderIcons: { folder: "Rocket" },
    folderLayouts: { folder: { columns: 4 } },
  })
  await action("Work", "Duplicate")
  await wait("Open Work (copy) folder")
  check(
    await page.evaluate(async () => {
      const data = await __fixture.storage.get(["folderIcons", "folderLayouts"])
      const id = __fixture.tree.children.find(
        (i) => i.title === "Work (copy)"
      )?.id
      return (
        data.folderIcons[id] === "Rocket" &&
        data.folderLayouts[id]?.columns === 4
      )
    }),
    "missing metadata on duplicate"
  )
  await action("Work", "Delete")
  await click("Delete folder")
  await click("Undo")
  await wait("Open Work folder")
  check(
    await page.evaluate(async () => {
      const data = await __fixture.storage.get(["folderIcons", "folderLayouts"])
      const restored = __fixture.tree.children.find((i) => i.title === "Work")
      return (
        restored.children.length === 50 &&
        data.folderIcons[restored.id] === "Rocket" &&
        data.folderLayouts[restored.id]?.columns === 4
      )
    }),
    "missing contents or metadata on undo"
  )
  await set({
    mainBackgroundImage:
      "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%3E%3C/svg%3E",
    dimming: 35,
    blur: 6,
  })
  await settings()
  const slider = page.getByRole("slider", { name: "Background blur" })
  await slider.waitFor()
  await slider.press("ArrowRight")
  await page.waitForFunction(() => {
    const layer = document.querySelector("#root > div > div[aria-hidden] > div")
    return (
      layer &&
      getComputedStyle(layer).filter.includes("blur(7px)") &&
      getComputedStyle(layer).filter.includes("brightness(0.65)")
    )
  })
  await close()
  check(!errors.length, errors.join("\n"))
}
