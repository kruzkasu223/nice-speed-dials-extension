// Run with Playwright installed separately. The empty profile path always
// gives this test a disposable browser profile, including its bookmark tree.
const { chromium } = require("playwright")
const path = require("node:path")
const assert = require("node:assert/strict")
;(async () => {
  const ext = path.resolve(
    process.env.BROWSER === "edge" ? ".output/edge-mv3" : ".output/chrome-mv3"
  )
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    locale: "en-US",
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
  })
  try {
    const worker =
      ctx.serviceWorkers()[0] ??
      (await ctx.waitForEvent("serviceworker", { timeout: 8000 }))
    const errors = []
    const url = new URL("newtab.html", worker.url()).href
    const a = await ctx.newPage(),
      b = await ctx.newPage()
    for (const p of [a, b]) {
      p.setDefaultTimeout(5000)
      p.on("pageerror", (e) => errors.push(e.message))
    }
    const fixture = await worker.evaluate(async () => {
      const name = "NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]"
      const [root] = await chrome.bookmarks.getTree()
      const bar =
        root.children.find((n) => n.folderType === "bookmarks-bar") ||
        root.children[0]
      const home =
        (await chrome.bookmarks.search({ title: name }))[0] ||
        (await chrome.bookmarks.create({ title: name }))
      const legacy = await chrome.bookmarks.create({
        parentId: home.id,
        title: "Legacy",
        url: "https://example.net/",
      })
      const folders = []
      for (let i = 0; i < 8; i++) {
        const f = await chrome.bookmarks.create({
          parentId: bar.id,
          title: i % 2 ? "Same name" : "Another",
        })
        await chrome.bookmarks.create({
          parentId: f.id,
          title: "Test " + i,
          url: "https://example.org/" + i,
        })
        folders.push(f.id)
      }
      await chrome.storage.local.set({
        gridColumns: 4,
        darkMode: false,
        rememberLastFolder: true,
        lastOpenedFolderId: home.id,
        folderLayouts: { [folders[0]]: { columns: 3 } },
      })
      return { home: home.id, bar: bar.id, folders, legacy: legacy.id }
    })
    await Promise.all([a.goto(url), b.goto(url)])
    const link = (p, name) =>
      p.getByRole("link", { name: "Open " + name, exact: true })
    const saved = () => worker.evaluate(() => chrome.storage.local.get())
    const set = (id) =>
      worker.evaluate(
        (id) =>
          id
            ? chrome.storage.local.set({ sourceFolderId: id })
            : chrome.storage.local.remove("sourceFolderId"),
        id
      )
    await link(a, "Legacy").waitFor()
    await a.bringToFront()
    console.log("native legacy source", fixture.home, await a.title())
    await a.getByRole("button", { name: "Open settings" }).click()
    await a.getByRole("button", { name: "Choose folder" }).click()
    // Inert toolbar buttons can still paint over Settings even when clicks
    // reach the drawer. Check the browser's actual paint order.
    const cdp = await ctx.newCDPSession(a)
    const { documents, strings } = await cdp.send(
      "DOMSnapshot.captureSnapshot",
      { computedStyles: [], includePaintOrder: true }
    )
    await cdp.detach()
    const { nodes: domNodes, layout } = documents[0]
    const paintOrder = (value) => {
      const id = strings.indexOf(value)
      const index = layout.nodeIndex.findIndex((i) =>
        domNodes.attributes[i].includes(id)
      )
      assert.ok(index >= 0, "Missing rendered element: " + value)
      return layout.paintOrders[index]
    }
    assert.ok(paintOrder("Open settings") < paintOrder("drawer-overlay"))
    assert.ok(paintOrder("drawer-overlay") < paintOrder("drawer-header"))
    const picker = a.getByRole("tree", { name: "Home folder", exact: true })
    const labels = await picker.locator("[data-folder-id]").allTextContents()
    assert.equal(new Set(labels).size, labels.length)
    await picker
      .locator('[data-folder-id="' + fixture.folders[0] + '"]')
      .click()
    await a.getByRole("button", { name: "Close settings" }).click()
    await link(b, "Test 0").waitFor()
    for (let i = 0; i < 24; i++) {
      const n = (i + 1) % 8
      await set(fixture.folders[n])
      await Promise.all([a, b].map((p) => link(p, "Test " + n).waitFor()))
      assert.equal(await a.getByRole("link").count(), 1)
    }
    await b.reload()
    await link(b, "Test 0").waitFor()
    await a.getByRole("button", { name: "Add a speed dial or folder" }).click()
    await a.locator("input[name=title]").fill("Unsaved")
    await set(fixture.folders[1])
    await a.getByRole("dialog").waitFor({ state: "hidden" })
    await link(a, "Test 1").waitFor()
    await a.getByRole("button", { name: "Add a speed dial or folder" }).click()
    await a.locator("input[name=title]").fill("Native")
    await a.locator("input[name=url]").fill("example.org/native")
    await a.getByRole("button", { name: "Add speed dial", exact: true }).click()
    await link(b, "Native").waitFor()
    const nodes = await worker.evaluate(() =>
      chrome.bookmarks.search({ title: "Native" })
    )
    assert.equal(nodes[0].parentId, fixture.folders[1])
    await worker.evaluate(
      (id) => chrome.bookmarks.removeTree(id),
      fixture.folders[1]
    )
    await a.getByText(/Can’t open your bookmarks/).waitFor()
    await set(null)
    await link(b, "Legacy").waitFor()
    await link(a, "Legacy").waitFor()
    const final = await saved()
    assert.equal(final.gridColumns, 4)
    assert.equal(final.darkMode, false)
    assert.equal(final.folderLayouts[fixture.folders[0]].columns, 3)
    assert.equal(
      (
        await worker.evaluate(
          async (id) =>
            (await chrome.bookmarks.getChildren(id)).map((x) => x.id),
          fixture.home
        )
      ).join(),
      fixture.legacy
    )
    // A tab with an edit dialog must not be able to pull a bookmark
    // back after it has moved outside Home in the native bookmark manager.
    const button = (name) => a.getByRole("button", { name, exact: true })
    const action = async (name, command) => {
      await button("Actions for " + name).click()
      await a.getByRole("menuitem", { name: command, exact: true }).click()
    }
    await action("Legacy", "Edit")
    await a.locator("input[name=title]").fill("Stale edit")
    await worker.evaluate(
      ({ legacy, bar }) => chrome.bookmarks.move(legacy, { parentId: bar }),
      fixture
    )
    await button("Save changes").click()
    await a.getByText(/Couldn’t save/).waitFor()
    const [outside] = await worker.evaluate(
      (id) => chrome.bookmarks.get(id),
      fixture.legacy
    )
    assert.equal(outside.title, "Legacy")
    assert.equal(outside.parentId, fixture.bar)
    await button("Discard changes").click()
    await worker.evaluate(
      ({ legacy, home }) => chrome.bookmarks.move(legacy, { parentId: home }),
      fixture
    )
    await link(a, "Legacy").waitFor()
    // Real recursive copy, delete and undo. Inspect browser IDs and metadata,
    // including the descendants that are not visible without opening folders.
    const original = await worker.evaluate(async (home) => {
      const top = await chrome.bookmarks.create({
        parentId: home,
        title: "Projects",
      })
      let parent = top
      const layouts = {},
        icons = {}
      for (let depth = 0; depth < 8; depth++) {
        layouts[parent.id] = { columns: depth + 2 }
        icons[parent.id] = depth % 2 ? "Star" : "Rocket"
        for (let j = 0; j < 8; j++)
          await chrome.bookmarks.create({
            parentId: parent.id,
            title: "Café 工作 " + depth + "-" + j,
            url: "https://example.org/" + depth + "/" + j,
          })
        if (depth < 7)
          parent = await chrome.bookmarks.create({
            parentId: parent.id,
            title: "Level " + (depth + 1),
          })
      }
      await chrome.storage.local.set({
        folderLayouts: layouts,
        folderIcons: icons,
      })
      return (await chrome.bookmarks.getSubTree(top.id))[0]
    }, fixture.home)
    const shape = (node) => [node.title, node.url, node.children?.map(shape)]
    const verifyTree = async (name) => {
      const deadline = Date.now() + 15000
      while (
        !(await worker.evaluate(async (name) => {
          const [top] = await chrome.bookmarks.search({ title: name })
          if (!top) return false
          let [node] = await chrome.bookmarks.getSubTree(top.id)
          const { folderLayouts, folderIcons } = await chrome.storage.local.get(
            ["folderLayouts", "folderIcons"]
          )
          for (let depth = 0; depth < 8; depth++) {
            if (
              !node ||
              folderLayouts?.[node.id]?.columns !== depth + 2 ||
              folderIcons?.[node.id] !== (depth % 2 ? "Star" : "Rocket")
            )
              return false
            node = node.children[8]
          }
          return true
        }, name))
      ) {
        assert.ok(
          Date.now() < deadline,
          "Incomplete folder and metadata: " + name
        )
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
      const tree = await worker.evaluate(async (name) => {
        const [top] = await chrome.bookmarks.search({ title: name })
        return (await chrome.bookmarks.getSubTree(top.id))[0]
      }, name)
      assert.notEqual(tree.id, original.id)
      assert.equal(tree.parentId, fixture.home)
      assert.deepEqual(shape(tree), shape({ ...original, title: name }))
      return tree
    }
    await action("Projects", "Duplicate")
    const copied = await verifyTree("Projects (copy)")
    await action("Projects", "Delete")
    await button("Delete folder").click()
    await button("Undo").click()
    const restored = await verifyTree("Projects")
    assert.equal(restored.index, original.index)
    assert.notEqual(restored.id, copied.id)
    await b
      .getByRole("button", { name: "Open Projects folder", exact: true })
      .click()
    await link(b, "Café 工作 0-0").waitFor()
    await b.reload()
    await link(b, "Café 工作 0-0").waitFor()
    // Simulate a rapid burst of source changes, then exercise a
    // full reset. Neither operation may move, copy or delete bookmarks.
    const snapshot = () => worker.evaluate(() => chrome.bookmarks.getTree())
    const previous = await snapshot()
    await worker.evaluate(
      async (ids) => {
        for (let i = 0; i < 80; i++)
          await chrome.storage.local.set({
            sourceFolderId: ids[i % ids.length],
          })
        await chrome.storage.local.set({
          sourceFolderId: ids[0],
          responsiveGrid: true,
          foldersFirst: true,
          showSearch: false,
          dimming: 43,
          blur: 7,
        })
      },
      fixture.folders.filter((_, i) => i !== 1)
    )
    for (const p of [a, b]) await link(p, "Test 0").waitFor()
    await button("Open settings").click()
    await button("Reset all settings").click()
    await button("Close settings").click()
    for (const p of [a, b]) await link(p, "Legacy").waitFor()
    const reset = await saved()
    for (const key of [
      "sourceFolderId",
      "foldersFirst",
      "responsiveGrid",
      "showSearch",
      "dimming",
      "blur",
    ])
      assert.equal(reset[key], undefined, key)
    assert.deepEqual(shape((await snapshot())[0]), shape(previous[0]))
    assert.deepEqual(errors, [])
    console.log("native two-tab checks passed")
  } finally {
    await ctx.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
