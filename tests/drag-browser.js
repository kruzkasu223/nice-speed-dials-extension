async function drag(page) {
  const base = "http://127.0.0.1:4173/"
  const messages = await (
    await page.request.get(base + "_locales/en/messages.json")
  ).json()
  await page.addInitScript((data) => (window.__messages = data), messages)
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
  await page.addInitScript(() => {
    const tree = window.__fixture.tree
    tree.children = [...tree.children.slice(0, 3), tree.children.at(-1)]
    tree.children[3].index = 3
  })
  await page.goto(base + "newtab.html")
  page.setDefaultTimeout(4000)
  const buttons = (name) => page.getByRole("button", { name, exact: true })
  const link = page.getByRole("link", { name: "Open Bookmark 0", exact: true })
  const folder = buttons("Open Work folder")
  async function move(from, to) {
    await page.waitForTimeout(500)
    const a = await from.boundingBox(),
      b = await to.boundingBox()
    const x = b.x + b.width / 2,
      y = b.y + b.height / 2
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    for (let i = 1; i <= 20; i++) {
      await page.mouse.move(
        a.x + a.width / 2 + ((x - a.x - a.width / 2) * i) / 20,
        a.y + a.height / 2 + ((y - a.y - a.height / 2) * i) / 20
      )
      await page.waitForTimeout(22)
    }
    await page.waitForTimeout(420)
    await page.mouse.up()
    await page.waitForTimeout(550)
  }
  await link.waitFor()
  await move(link, folder)
  await page.waitForFunction(
    () => !__fixture.tree.children.some((n) => n.id === "b0")
  )
  await folder.click()
  await link.scrollIntoViewIfNeeded()
  await move(link, buttons("Home"))
  await buttons("Home").click()
  await link.waitFor()
  await page.waitForFunction(() => __fixture.calls.move === 2)
  await move(
    link,
    page.getByRole("link", { name: "Open Bookmark 1", exact: true })
  )
  await page.waitForFunction(() => __fixture.tree.children[0].id === "b0")
  await page.evaluate(() => __fixture.storage.set({ disableDragAndDrop: true }))
  await move(link, folder)
  if ((await page.evaluate(() => __fixture.calls.move)) !== 3)
    throw Error("drag lock ignored")
  return "Moved into folder, back to Home, reordered and honored drag lock"
}
