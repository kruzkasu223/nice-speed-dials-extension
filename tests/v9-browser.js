// Serve the production build at 4173. Only the isolated bookmark fixture is used.
async function v9(page) {
  const base = "http://127.0.0.1:4173/"
  const messages = await (
    await page.request.get(base + "_locales/en/messages.json")
  ).json()
  await page.addInitScript((data) => (window.__messages = data), messages)
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
  await page.addInitScript(() => {
    const f = window.__fixture
    const other = {
      id: "bar",
      parentId: "0",
      folderType: "bookmarks-bar",
      title: "Bookmarks bar",
      children: [
        {
          id: "external",
          title: "Other",
          index: 0,
          parentId: "bar",
          url: "https://other.org/",
        },
        {
          id: "sub",
          title: "Work",
          index: 1,
          parentId: "bar",
          children: [
            {
              id: "external2",
              title: "Deep",
              parentId: "sub",
              index: 0,
              url: "https://example.com/1",
            },
          ],
        },
        {
          id: "empty",
          title: "Empty",
          index: 2,
          parentId: "bar",
          children: [],
        },
      ],
    }
    const managed = {
      id: "managed",
      parentId: "0",
      folderType: "managed",
      title: "Managed",
      unmodifiable: "managed",
      children: [],
    }
    f.tree.parentId = "0"
    f.root.children.push(other, managed)
  })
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
  await page.locator("[data-monogram]").first().waitFor()
  await set({ responsiveGrid: true, gridColumns: 20 })
  await page.waitForFunction(() => document.documentElement.scrollWidth <= 900)
  const toolbar = async (name) =>
    Promise.all(
      [name, "Open settings"].map(async (label) => {
        const box = await button(label).boundingBox()
        return [box.x, box.y]
      })
    )
  const initial = JSON.stringify(await toolbar("Search speed dials"))
  await click("Search speed dials")
  await page.getByRole("combobox").waitFor()
  check(
    initial === JSON.stringify(await toolbar("Close")),
    "search moved the toolbar"
  )
  await click("Close")
  check(
    initial === JSON.stringify(await toolbar("Search speed dials")),
    "close moved the toolbar"
  )
  await click("Open Work folder")
  await page.waitForFunction(() => scrollY === 0)
  await page.evaluate(() => scrollTo(0, 999))
  check((await button("Home").boundingBox()).y >= 0, "lost breadcrumb")
  const docs = await page.evaluate(() =>
    __fixture.bookmarks.create({ parentId: "folder", title: "Dev docs" })
  )
  await click("Open Dev docs folder")
  await wait("Dev docs")
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 600 })
    check(
      await page.locator("nav ol").evaluate((list) => {
        const current = list.querySelector('[aria-current="page"] span')
        return (
          list.scrollWidth <= list.clientWidth &&
          list.offsetHeight === list.firstElementChild.offsetHeight &&
          current.clientWidth > 0 &&
          current.scrollWidth <= current.clientWidth
        )
      }),
      "breadcrumb wrapped or clipped at " + width
    )
  }
  await button("Work").hover()
  await page.getByRole("tooltip", { name: "Work", exact: true }).waitFor()
  await click("Work")
  await wait("Open Dev docs folder")
  await page.evaluate((id) => __fixture.bookmarks.removeTree(id), docs.id)
  await page.setViewportSize({ width: 900, height: 600 })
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
    rememberLastFolder: true,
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
  await click("Open Work folder")
  const before = await page.evaluate(() =>
    JSON.stringify(__fixture.tree.children.filter((n) => !n.folderType))
  )
  await settings()
  const tab = (name) => page.getByRole("tab", { name, exact: true })
  await tab("General").press("ArrowDown")
  await page.getByRole("tabpanel", { name: "Appearance" }).waitFor()
  await tab("Appearance").press("ArrowDown")
  await page.getByRole("spinbutton").waitFor()
  await tab("Layout").press("End")
  await page.getByRole("tabpanel", { name: "About" }).waitFor()
  await page.evaluate(() => {
    window.openedTabs = []
    browser.tabs.create = async ({ url }) => openedTabs.push(url)
  })
  await click("Support development")
  check(
    await page.evaluate(
      () => openedTabs[0] === "https://buymeacoffee.com/nsde"
    ),
    "Support did not open directly"
  )
  await tab("About").press("ArrowUp")
  await page.getByText("Esc", { exact: true }).waitFor()
  await tab("Shortcuts").press("Home")
  await click("Choose folder")
  const selector = page.getByRole("tree", { name: "Home folder", exact: true })
  check(
    (await selector.locator("[data-folder-id]").count()) === 6,
    "wrong source choices"
  )
  await page.waitForFunction(() =>
    document.activeElement.matches("[data-folder-id][data-selected]")
  )
  await key("Escape")
  await selector.waitFor({ state: "hidden" })
  await click("Choose folder")
  await selector.locator('[data-folder-id="empty"]').click()
  await selector.waitFor({ state: "hidden" })
  await click("Choose folder")
  await page.waitForFunction(
    () => document.activeElement.getAttribute("data-folder-id") === "empty"
  )
  await selector.locator('[data-folder-id="bar"]').click()
  await close()
  await link("Other").waitFor()
  await click("Open Empty folder")
  await page.getByText("This folder is empty").waitFor()
  await click("Home")
  await click("Open Work folder")
  await link("Deep").waitFor()
  await page.goBack()
  await link("Other").waitFor()
  await page.goForward()
  await link("Deep").waitFor()
  await key("a")
  await title.fill("External addition")
  await address.fill("example.org/new")
  await click("Add speed dial")
  await link("External addition").waitFor()
  await page.evaluate(() =>
    __fixture.bookmarks.update("bar", { title: "Renamed" })
  )
  await set({ sourceFolderId: "sub" })
  await link("Deep").waitFor()
  await page.waitForFunction(() => !document.querySelector("nav"))
  await set({ sourceFolderId: "bar" })
  await link("Other").waitFor()
  await action("Work", "Delete")
  await click("Delete folder")
  await click("Undo")
  await wait("Open Work folder")
  await click("Open Work folder")
  await link("External addition").waitFor()
  check(
    before ===
      (await page.evaluate(() =>
        JSON.stringify(__fixture.tree.children.filter((n) => !n.folderType))
      )),
    "altered default bookmarks"
  )
  await settings()
  const resetHome = button("Reset Home folder to default")
  await resetHome.click()
  await resetHome.waitFor({ state: "detached" })
  await close()
  await link("Bookmark 0").waitFor()
  await set({
    mainBackgroundImage:
      "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%3E%3C/svg%3E",
    dimming: 35,
    blur: 6,
  })
  await settings()
  await page.getByRole("tab", { name: "Appearance" }).click()
  const slider = page.getByRole("slider", { name: "Background blur" })
  await slider.waitFor()
  await slider.press("ArrowRight")
  await page.waitForFunction(() => {
    const layer = document.querySelector("#wallpaper")
    return (
      layer &&
      getComputedStyle(layer).filter.includes("blur(7px)") &&
      getComputedStyle(layer).filter.includes("brightness(0.65)")
    )
  })
  await close()
  await set({ sourceFolderId: "missing" })
  await page.getByText(/Can’t open your bookmarks/).waitFor()
  await set({ sourceFolderId: "external" })
  await set({ sourceFolderId: "managed" })
  await page.getByText(/Can’t open your bookmarks/).waitFor()
  await set({ sourceFolderId: "bar" })
  await link("Other").waitFor()
  await page.evaluate(() => __fixture.bookmarks.removeTree("bar"))
  await page.getByText(/Can’t open your bookmarks/).waitFor()
  await page.evaluate(() => __fixture.storage.remove("sourceFolderId"))
  await link("Bookmark 0").waitFor()
  // Even if the v8 root has been moved, its ancestors must not be
  // recursively deleted through another Home.
  await page.evaluate(async () => {
    const { bookmarks } = __fixture
    const outside = await bookmarks.create({ parentId: "0", title: "Outside" })
    const parent = await bookmarks.create({
      parentId: outside.id,
      title: "Container",
    })
    await bookmarks.move("root", { parentId: parent.id })
    await __fixture.storage.set({ sourceFolderId: outside.id })
  })
  await wait("Open Container folder")
  await action("Container", "Delete")
  await click("Delete folder")
  await page.getByText(/Couldn’t delete/).waitFor()
  check(
    await page.evaluate(
      async () => (await __fixture.bookmarks.get("root")).length === 1
    ),
    "deleted v8 root"
  )
  check(!errors.length, errors.join("\n"))
  return "v9 grid, keyboard, search, failure retry, duplicate detection, nested undo, copy and source isolation passed"
}
