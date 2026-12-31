// Keep the authoritative settings read pending across reload, so the very
// first rendered frame must come from the new tab's local paint cache.
async function appearance(page) {
  const base = "http://127.0.0.1:4173/"
  const messages = await (
    await page.request.get(base + "_locales/en/messages.json")
  ).json()
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
  await page.addInitScript((data) => {
    window.__messages = data
    const storage = __fixture.storage
    storage.set({ mainBackgroundColor: "#193652", darkMode: false })
    const get = storage.get
    if (location.search) {
      const gate = new Promise((resolve) => (window.resumeStorage = resolve))
      storage.get = async (keys) => {
        await gate
        return get(keys)
      }
    }
  }, messages)
  page.setDefaultTimeout(4000)
  await page.goto(base + "newtab.html")
  await page.waitForFunction(
    () => getComputedStyle(document.body).backgroundColor === "rgb(25, 54, 82)"
  )
  const initial = async (query) => {
    await page.goto(base + "newtab.html?" + query)
    return page.evaluate(() => {
      const layer = getComputedStyle(document.querySelector("#wallpaper"))
      return {
        image: layer.backgroundImage,
        filter: layer.filter,
        color: getComputedStyle(document.body).backgroundColor,
        dark: document.documentElement.classList.contains("dark"),
      }
    })
  }
  const color = await initial("color")
  if (color.dark || color.color !== "rgb(25, 54, 82)")
    throw Error(JSON.stringify(color))
  await page.evaluate(() => resumeStorage())
  await page.locator("[data-dial-id]").first().waitFor()
  await page.evaluate(() =>
    __fixture.storage.set({
      mainBackgroundImage:
        "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%3E%3C/svg%3E",
      dimming: 35,
      blur: 7,
    })
  )
  await page.waitForFunction(() => !!localStorage.getItem("newtab-wallpaper"))
  const wallpaper = await initial("wallpaper")
  if (
    !wallpaper.image.includes("data:image/") ||
    wallpaper.filter !== "blur(7px) brightness(0.65)"
  )
    throw Error(JSON.stringify(wallpaper))
  await page.evaluate(() => resumeStorage())
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("#wallpaper")).backgroundImage ===
        "none" && !localStorage.getItem("newtab-wallpaper")
  )
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("blocked")
      },
    })
  )
  await page.goto(base + "newtab.html")
  await page.waitForFunction(
    () => getComputedStyle(document.body).backgroundColor === "rgb(25, 54, 82)"
  )
  return "Color, wallpaper, effects, removal and blocked cache passed"
}
