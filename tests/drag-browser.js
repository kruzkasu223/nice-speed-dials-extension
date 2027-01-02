async function drag(page) {
  const base = "http://127.0.0.1:4173/"
  const messages = await (
    await page.request.get(base + "_locales/en/messages.json")
  ).json()
  await page.addInitScript((data) => (window.__messages = data), messages)
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
  await page.addInitScript(() => {
    // Record even short animations without racing the first rendered frame.
    window.dropAnimations = []
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options)
      if (options?.duration && frames[0]?.transform)
        dropAnimations.push({
          id: this.dataset.dialId,
          fade: frames.at(-1).opacity === 0,
        })
      return animation
    }
    const tree = window.__fixture.tree
    tree.children = [...tree.children.slice(0, 3), tree.children.at(-1)]
    tree.children[3].index = 3
  })
  await page.goto(base + "newtab.html")
  page.setDefaultTimeout(4000)
  const buttons = (name) => page.getByRole("button", { name, exact: true })
  const link = page.getByRole("link", { name: "Open Bookmark 0", exact: true })
  const folder = buttons("Open Work folder")
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  async function move(from, to, zone, offset = 0.5, cancel = false) {
    await page.evaluate(() => {
      dropAnimations.length = 0
    })
    await page.waitForTimeout(500)
    const a = await from.boundingBox(),
      b = await to.boundingBox()
    const x = b.x + b.width * offset,
      y = b.y + b.height * offset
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
    if (zone) {
      const end = await to.boundingBox()
      if (end.x !== b.x || end.y !== b.y) throw Error("Drop target moved")
      const mark = await to.evaluate(
        (el) => el.closest("[data-dial-id]").dataset.drop
      )
      if (mark !== zone) throw Error("Expected " + zone + ", got " + mark)
    }
    if (await to.evaluate((el) => el.hasAttribute("data-parent-id"))) {
      const preview = await page
        .locator("#dnd-action-dragged-el [data-dial-action]")
        .boundingBox()
      const bar = await page.locator("nav").boundingBox()
      if (!preview || preview.y < bar.y + bar.height)
        throw Error("Dragged dial overlaps the breadcrumb")
    }
    if (await page.evaluate(() => dropAnimations.length))
      throw Error("Animated before release")
    if (cancel) await page.keyboard.press("Escape")
    await page.mouse.up()
    await page.waitForTimeout(550)
    if (
      await page.locator("#dnd-action-dragged-el, [data-dial-preview]").count()
    )
      throw Error("Left a drag preview behind")
    return page.evaluate(() => dropAnimations)
  }
  await link.waitFor()
  const cancelled = await move(link, folder, "inside", 0.5, true)
  if (
    cancelled.length !== 1 ||
    cancelled[0].id !== "b0" ||
    (await page.evaluate(() => __fixture.calls.move))
  )
    throw Error("Escape did not return the dial to its source")
  const into = await move(link, folder, "inside")
  if (!into.some((a) => a.fade)) throw Error("Missing folder drop animation")
  await page.waitForFunction(
    () => !__fixture.tree.children.some((n) => n.id === "b0")
  )
  await folder.click()
  await link.scrollIntoViewIfNeeded()
  const back = await move(link, buttons("Home"))
  if (!back.some((a) => a.fade))
    throw Error("Missing breadcrumb drop animation")
  await buttons("Home").click()
  await link.waitFor()
  await page.waitForFunction(() => __fixture.calls.move === 2)
  await move(
    link,
    page.getByRole("link", { name: "Open Bookmark 1", exact: true })
  )
  await page.waitForFunction(() => __fixture.tree.children[0].id === "b0")
  const order = (expected) =>
    page.waitForFunction(
      (value) => __fixture.tree.children.map((n) => n.id).join() === value,
      expected
    )
  const sorted = await move(link, folder, "after", 0.93)
  if (
    !sorted.some((a) => a.id === "folder") ||
    !sorted.some((a) => a.id === "b0")
  )
    throw Error("Missing reorder animation")
  await order("b1,b2,folder,b0")
  await page.emulateMedia({ reducedMotion: "reduce" })
  const reduced = await move(link, folder, "before", 0.07)
  if (reduced.length) throw Error("Animated with reduced motion enabled")
  await order("b1,b2,b0,folder")
  await page.evaluate(() => __fixture.storage.set({ disableDragAndDrop: true }))
  await move(link, folder)
  if ((await page.evaluate(() => __fixture.calls.move)) !== 5)
    throw Error("drag lock ignored")
  if (errors.length) throw Error(errors.join(", "))
  return "Folder, Home, reorder, Escape, reduced motion and drag lock passed"
}
