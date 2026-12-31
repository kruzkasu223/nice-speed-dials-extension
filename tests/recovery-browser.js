// Controlled faults that would be unsafe or hard to provoke on real bookmarks.
async function recovery(page) {
  const base = "http://127.0.0.1:4173/"
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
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
        const api = __fixture.bookmarks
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
  // A denied delete must keep the confirmation open and preserve the tree.
  await action("Work", "Delete")
  await fault("removeTree")
  await click("Delete folder")
  await page.getByText(/Couldn’t delete/).waitFor()
  await unchanged()
  await click("Keep folder")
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
  check(!errors.length, errors.join("\n"))
  return "Denied delete, double submit and duplicate override passed"
}
