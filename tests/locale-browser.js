// Test all locales without changing the host browser or OS language.
async function locales(page) {
  const base = "http://127.0.0.1:4173/"
  const names =
    "en es de ja fr pt_BR ru it nl pl tr id zh_CN zh_TW cs vi ko ar uk hu".split(
      " "
    )
  const dictionaries = Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [
        name,
        await (
          await page.request.get(base + "_locales/" + name + "/messages.json")
        ).json(),
      ])
    )
  )
  await page.addInitScript((data) => {
    const lang = location.search.slice(1)
    window.__locale = lang
    window.__messages = data[lang]
  }, dictionaries)
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
  await page.addInitScript(() => {
    __fixture.tree.children.splice(7, 93)
    __fixture.tree.children[0].title =
      "Projektübersicht für die internationale Zusammenarbeit"
    __fixture.tree.children[1].title = "東京"
    __fixture.tree.children[2].title = "مجلد العمل"
    __fixture.tree.children[3].title = "Café"
    __fixture.storage.set({
      responsiveGrid: true,
      darkMode: !["fr", "ar", "es"].includes(__locale),
    })
  })
  page.setDefaultTimeout(3000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const stats = []
  for (const lang of names) {
    const messages = dictionaries[lang]
    const button = (key) =>
      page
        .getByRole("button", { name: messages[key].message, exact: true })
        .first()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(base + "newtab.html?" + lang)
    await button("openSettings").click()
    const drawer = page.getByRole("dialog")
    await drawer.waitFor()
    await button("closeSettings").waitFor()
    await page.waitForTimeout(250)
    const separated = await drawer.evaluate((el) => {
      const top = getComputedStyle(
        el.querySelector("[data-slot=drawer-header]")
      )
      const bottom = getComputedStyle(
        el.querySelector("[data-slot=drawer-footer]")
      )
      return (
        top.backgroundColor === bottom.backgroundColor &&
        top.borderBottomWidth === "1px" &&
        top.borderBottomColor === bottom.borderTopColor
      )
    })
    if (!separated)
      errors.push([lang, "missing header divider or mismatched surface"])
    const tooltip = page.locator("[data-slot=tooltip-content][data-state=open]")
    const categories = ["general", "appearance", "layout", "shortcuts", "about"]
    const tab = (key) =>
      drawer.getByRole("tab", { name: messages[key].message, exact: true })
    if (lang === "en") {
      await page.setViewportSize({ width: 639, height: 768 })
      await button("closeSettings").press("Tab")
      for (const key of categories) {
        if (key !== "general") await page.keyboard.press("ArrowDown")
        await tooltip.filter({ hasText: messages[key].message }).waitFor()
        await drawer
          .getByRole("tabpanel", { name: messages[key].message, exact: true })
          .waitFor()
      }
      await page.setViewportSize({ width: 640, height: 768 })
      await tooltip.waitFor({ state: "hidden" })
      await tab("about").locator("span").waitFor()
      await page.keyboard.press("Home")
      await tab("general").and(page.locator(":focus")).waitFor()
      // Larger text can leave too little room for labels even on desktop.
      await page.setViewportSize({ width: 800, height: 950 })
      await page.evaluate(
        () => (document.documentElement.style.fontSize = "200%")
      )
      await tab("general").locator("span").waitFor({ state: "hidden" })
      await tab("appearance").hover()
      await tooltip.filter({ hasText: messages.appearance.message }).waitFor()
      await page.mouse.move(0, 0)
      await tooltip.waitFor({ state: "hidden" })
      await page.evaluate(() =>
        document.documentElement.style.removeProperty("font-size")
      )
      await tab("general").locator("span").waitFor()
      await tooltip.waitFor({ state: "hidden" })
    }
    for (const width of [390, 1366]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 })
      for (const key of categories) {
        if ((await tab(key).getAttribute("title")) !== null)
          errors.push([lang, key, "native title"])
        if (width === 390) {
          await tab(key).hover()
          await tooltip.filter({ hasText: messages[key].message }).waitFor()
          if (key === "appearance" && ["ar", "en"].includes(lang)) {
            await page.screenshot({
              path: "output/playwright/settings-tooltip-" + lang + ".png",
              animations: "disabled",
            })
          }
        } else if (key === "general") {
          await tab(key).hover()
          await page.waitForTimeout(100)
          if (await tooltip.count())
            errors.push([lang, "unexpected wide-screen tooltip"])
        }
        await tab(key).click()
        const panel = drawer.getByRole("tabpanel", {
          name: messages[key].message,
          exact: true,
        })
        await panel
          .getByRole("heading", { name: messages[key].message, exact: true })
          .waitFor()
        await page.waitForFunction(
          () => document.querySelectorAll("[role=tabpanel]").length === 1
        )
        if (key === "layout") {
          for (const setting of ["responsive", "foldersFirst"]) {
            const name = messages.aboutSetting.message.replace(
              "$value$",
              messages[setting].message
            )
            await panel.getByRole("button", { name, exact: true }).hover()
            const hint = tooltip.filter({
              hasText: messages[setting + "Hint"].message,
            })
            await hint.waitFor()
            const fits = await hint.evaluate((el) => {
              const rect = el.getBoundingClientRect()
              return (
                rect.left >= 0 &&
                rect.right <= innerWidth &&
                el.scrollWidth <= el.clientWidth
              )
            })
            if (!fits) errors.push([lang, setting, width, "tooltip overflow"])
          }
          await page.mouse.move(0, 0)
          await tooltip.waitFor({ state: "hidden" })
        }
        const metrics = await drawer.evaluate((d) => {
          const out = Array.from(
            d.querySelectorAll(
              "button,p,h3,[data-slot=scroll-area-viewport],[role=tablist],[role=tabpanel]"
            )
          ).filter(
            (el) => el.clientWidth && el.scrollWidth > el.clientWidth + 3
          )
          for (const thumb of d.querySelectorAll("[data-slot=switch-thumb]")) {
            const track = thumb.parentElement.getBoundingClientRect()
            const bounds = thumb.getBoundingClientRect()
            if (bounds.left < track.left - 1 || bounds.right > track.right + 1)
              out.push(thumb)
          }
          for (const group of d.querySelectorAll(
            "[data-slot=slider-marker-group]"
          )) {
            const marks = Array.from(
              group.querySelectorAll(
                "[data-slot=slider-marker] > span:last-child"
              )
            )
              .filter(
                (el) =>
                  el.clientWidth &&
                  getComputedStyle(el).visibility === "visible"
              )
              .sort(
                (a, b) =>
                  a.getBoundingClientRect().x - b.getBoundingClientRect().x
              )
            let end = -Infinity
            for (const mark of marks) {
              const rect = mark.getBoundingClientRect()
              if (rect.height > 18 || rect.left < end) out.push(mark)
              end = rect.right
            }
          }
          const labels = d.querySelectorAll("[role=tab] > span")
          const sidebar = d.querySelector("[role=tablist]")
          const rect = sidebar.getBoundingClientRect()
          return {
            overflow: out.map((el) => [
              el.getAttribute("data-slot") ?? el.tagName,
              el.scrollWidth - el.clientWidth,
              el.innerText.slice(0, 28),
            ]),
            width: d.offsetWidth,
            pageWidth: document.documentElement.scrollWidth,
            labels: Array.from(labels).filter((el) => el.clientWidth).length,
            rtl: document.dir === "rtl",
            sidebarLeft: rect.left < d.getBoundingClientRect().left + 5,
            lang: document.documentElement.lang,
          }
        })
        if (
          metrics.overflow.length ||
          metrics.pageWidth > width ||
          metrics.width !== (width === 390 ? 342 : 602) ||
          metrics.labels !== (width === 390 ? 0 : 5) ||
          metrics.rtl !== (lang === "ar") ||
          metrics.sidebarLeft !== metrics.rtl ||
          metrics.lang !== lang.replace("_", "-")
        )
          errors.push([lang, key, width, metrics])
        if (["ar", "en", "zh_TW", "de"].includes(lang) && key === "general") {
          await page.mouse.move(0, 0)
          await drawer.screenshot({
            path:
              "output/playwright/settings-v9-" + lang + "-" + width + ".png",
            animations: "disabled",
          })
        }
      }
    }
    stats.push(lang)
    await page.setViewportSize({ width: 390, height: 844 })
    await button("closeSettings").click()
    await button("addLabel").click()
    await page.locator("[name=title]").fill("Test")
    await page.locator("[name=url]").fill("example.com/1")
    await button("addAnyway").waitFor()
    await button("cancel").click()
    await button("search").click()
    await page.getByRole("combobox").fill("cafe")
    await page.getByRole("option", { name: /Café/ }).waitFor()
    if (lang === "en") {
      await page.setViewportSize({ width: 1200, height: 750 })
      await page.screenshot({
        path: "output/playwright/v9-search.png",
        animations: "disabled",
      })
      // Move Search to the edge even when its translated label is short.
      await page.evaluate(() =>
        __fixture.storage.set({
          showAddNewButton: false,
          showSettingsButton: false,
        })
      )
      await button("openSettings").waitFor({ state: "hidden" })
    }
    await page.mouse.move(0, 0)
    await button("close").hover()
    await tooltip
      .filter({ hasText: messages.close.message })
      .evaluate(async (el) => {
        await Promise.all(
          el.getAnimations().map((animation) => animation.finished)
        )
      })
    await button("close").click()
    // The overflow only lasts for the tooltip's exit animation.
    const fits = await page.evaluate(() => {
      const root = document.documentElement
      return (
        root.scrollWidth <= root.clientWidth &&
        root.scrollHeight <= root.clientHeight
      )
    })
    if (!fits) errors.push([lang, "closing search added scrollbars"])
  }
  if (errors.length) throw Error(JSON.stringify(errors))
  return stats
}
