// Check live overrides in an isolated profile, including already open tabs.
const { chromium } = require("playwright")
const path = require("node:path")
const fs = require("node:fs")
const assert = require("node:assert/strict")

;(async () => {
  const ext = path.resolve(
    process.env.BROWSER === "edge" ? ".output/edge-mv3" : ".output/chrome-mv3"
  )
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
  })
  try {
    const worker =
      ctx.serviceWorkers()[0] ??
      (await ctx.waitForEvent("serviceworker", { timeout: 8000 }))
    const errors = []
    const open = async (file) => {
      const page = await ctx.newPage()
      page.setDefaultTimeout(4500)
      page.on("pageerror", (error) => errors.push(error.message))
      await page.goto(new URL(file, worker.url()).href)
      return page
    }
    const page = await open("newtab.html")
    const draft = await open("newtab.html")
    const notes = await open("update.html")
    const auto = await worker.evaluate(() =>
      chrome.i18n.getMessage("languageCode")
    )
    const load = (code) =>
      JSON.parse(
        fs.readFileSync(
          path.join(ext, "_locales", code, "messages.json"),
          "utf8"
        )
      )
    const original = load(auto.replace("-", "_"))
    const button = (p, name) => p.getByRole("button", { name, exact: true })
    await button(draft, original.addLabel.message).click()
    await draft.locator("[name=title]").fill("Unsaved draft")
    await button(draft, original.addDial.message).click()
    await page.bringToFront()
    await button(page, original.openSettings.message).click()
    const selector = page.getByRole("combobox")
    const list = page.getByRole("listbox")
    const choose = async (code) => {
      await selector.click()
      await list.locator(`[role=option][data-value="${code}"]`).click()
      await list.waitFor({ state: "hidden" })
    }
    await selector.waitFor()
    assert.equal(await selector.innerText(), original.browserLanguage.message)
    await selector.press("Enter")
    await page.locator("[role=listbox]:focus").waitFor()
    const labels = await list
      .getByRole("option")
      .evaluateAll((els) =>
        Object.fromEntries(els.map((el) => [el.dataset.value, el.innerText]))
      )
    const options = Object.keys(labels)
    assert.equal(options[0], "auto")
    assert.deepEqual(
      options.slice(1).sort(),
      fs.readdirSync(path.join(ext, "_locales")).sort()
    )
    assert.equal(
      await list.locator('[aria-selected="true"]').getAttribute("data-value"),
      "auto"
    )
    await page.keyboard.press("End")
    await list
      .locator(`[data-value="${options.at(-1)}"][data-highlighted]`)
      .waitFor()
    await page.keyboard.press("Escape")
    await list.waitFor({ state: "hidden" })
    await page.locator("[role=combobox]:focus").waitFor()
    assert.equal(await selector.innerText(), original.browserLanguage.message)
    const check = async (code) => {
      const m = code ? load(code) : original
      for (const p of [page, draft, notes]) {
        await p.waitForFunction(
          (lang) =>
            document.documentElement.lang === lang &&
            document.dir === (lang === "ar" ? "rtl" : "ltr"),
          m.languageCode.message
        )
      }
      await page
        .getByRole("combobox", { name: m.language.message, exact: true })
        .waitFor()
      assert.equal(
        await selector.innerText(),
        code ? labels[code] : original.browserLanguage.message
      )
      assert.equal(await page.title(), m.newTab.message)
      assert.equal(
        await notes.title(),
        m.releaseNotes.message + " | Nice Speed Dials"
      )
      await button(draft, m.cancel.message).waitFor()
      await draft.getByText(m.enterAddress.message, { exact: true }).waitFor()
      assert.equal(
        await draft.locator("[name=title]").inputValue(),
        "Unsaved draft"
      )
    }
    for (const code of options.slice(1)) {
      await choose(code)
      await check(code)
    }
    await choose("ar")
    await check("ar")
    await page.reload()
    const ar = load("ar")
    // Verify the drawer moves toward the same edge it is docked to.
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.evaluate(() => {
      window.drawerSlides = []
      document.addEventListener("animationstart", ({ target }) => {
        if (target.dataset.slot !== "drawer-content") return
        const state = target.dataset.state
        const phase = state === "open" ? "enter" : "exit"
        const x = getComputedStyle(target).getPropertyValue(
          "--tw-" + phase + "-translate-x"
        )
        window.drawerSlides.push([state, Math.sign(parseFloat(x))])
      })
    })
    for (const [code, next] of [
      ["ar", "en"],
      ["en", "ar"],
    ]) {
      const m = load(code)
      await button(page, m.openSettings.message).click()
      await check(code)
      await button(page, m.closeSettings.message).click()
      await page.getByRole("dialog").waitFor({ state: "detached" })
      await button(page, m.openSettings.message).click()
      await choose(next)
      await check(next)
      await button(page, load(next).closeSettings.message).click()
      await page.getByRole("dialog").waitFor({ state: "detached" })
    }
    assert.deepEqual(await page.evaluate(() => window.drawerSlides), [
      ["open", -1],
      ["closed", -1],
      ["open", -1],
      ["closed", 1],
      ["open", 1],
      ["closed", 1],
      ["open", 1],
      ["closed", -1],
    ])
    await button(page, ar.openSettings.message).click()
    await check("ar")
    await button(
      page,
      ar.resetSetting.message.replace("$value$", ar.language.message)
    ).click()
    await check("")
    await selector.press("Enter")
    await page.locator("[role=listbox]:focus").waitFor()
    await page.keyboard.press("d")
    await list.locator('[data-value="de"][data-highlighted]').waitFor()
    await page.keyboard.press("Enter")
    await check("de")
    await button(page, load("de").resetAll.message).click()
    await check("")
    assert.deepEqual(errors, [])
    console.log(
      "All overrides, keyboard navigation, open tabs, draft retention, RTL drawer motion, reload and resets passed"
    )
  } finally {
    await ctx.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
