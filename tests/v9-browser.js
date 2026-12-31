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
  const action = async (name, op) => {
    await click("Actions for " + name)
    await page.getByRole("menuitem", { name: op, exact: true }).click()
  }
  page.setDefaultTimeout(4500)
  await page.setViewportSize({ width: 900, height: 600 })
  await page.goto(base + "newtab.html")
  await wait("Open Work folder")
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
  check(!errors.length, errors.join("\n"))
}
