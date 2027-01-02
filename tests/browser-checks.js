// Run with playwright-cli run-code --filename tests/browser-checks.js after
// serving the Chrome build at http://127.0.0.1:4173.
async function runChecks(page) {
  const check = (condition, message) => {
    if (!condition) throw new Error(message)
  }
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  const messages = await (
    await page.request.get("http://127.0.0.1:4173/_locales/en/messages.json")
  ).json()
  await page.addInitScript((data) => (window.__messages = data), messages)
  await page.addInitScript({ path: "tests/fixtures/browser.js" })
  await page.goto("http://127.0.0.1:4173/newtab.html")
  await page
    .getByRole("button", { name: "Open Work folder", exact: true })
    .waitFor()
  const metrics = () =>
    page.evaluate(() => ({
      calls: { ...__fixture.calls },
      listeners: __fixture.listeners(),
      scripts: performance
        .getEntriesByType("resource")
        .filter((e) => e.name.endsWith(".js"))
        .map((e) => ({
          name: e.name.split("/").pop(),
          bytes: e.decodedBodySize,
        })),
    }))
  const initial = await metrics()
  check(
    initial.listeners < 30,
    "Initial listener count must not scale with dial count"
  )
  check(
    !initial.scripts.some((s) =>
      /SettingsDrawer|InputModal|folderIconCatalog/.test(s.name)
    ),
    "Optional UI was loaded on startup"
  )
  for (let i = 0; i < 3; i++) {
    await page
      .getByRole("button", { name: "Open Work folder", exact: true })
      .click()
    await page.getByRole("button", { name: "Home", exact: true }).click()
  }
  const navigation = await metrics()
  check(
    navigation.listeners === initial.listeners,
    "Folder navigation leaked storage listeners"
  )
  check(
    navigation.calls.getSubTree === initial.calls.getSubTree,
    "Unchanged navigation fetched the tree again"
  )
  await page.evaluate(() => {
    window.__retainedDial = document.querySelector(
      'a[aria-label="Open Bookmark 0"]'
    )
    for (let i = 0; i < 100; i++)
      __fixture.bookmarks.onChanged.emit("b0", { title: "Bookmark 0" })
  })
  await page.waitForTimeout(300)
  const burst = await metrics()
  check(
    burst.calls.getSubTree === navigation.calls.getSubTree + 1,
    "Event burst did not coalesce"
  )
  check(
    burst.listeners === initial.listeners,
    "Bookmark refresh leaked listeners"
  )
  check(
    await page.evaluate(
      () =>
        __retainedDial ===
        document.querySelector('a[aria-label="Open Bookmark 0"]')
    ),
    "Refresh recreated an unchanged dial"
  )

  await page.evaluate(() => {
    __fixture.bookmarks.onImportBegan.emit()
    for (let i = 0; i < 100; i++) __fixture.bookmarks.onChanged.emit("b0", {})
  })
  await page.waitForTimeout(150)
  check(
    (await metrics()).calls.getSubTree === burst.calls.getSubTree,
    "Import refreshed before completion"
  )
  await page.evaluate(() => __fixture.bookmarks.onImportEnded.emit())
  await page.waitForTimeout(150)
  check(
    (await metrics()).calls.getSubTree === burst.calls.getSubTree + 1,
    "Import did not refresh after completion"
  )

  // Ensure the context-menu settings command still works before lazy UI is loaded.
  await page.evaluate(() =>
    __fixture.storage.set({ toggleSettingsDrawer: true })
  )
  await page.getByRole("dialog", { name: "Settings", exact: true }).waitFor()
  await page.getByRole("tab", { name: "Appearance" }).click()
  const waitForColors = (background, text) =>
    page.waitForFunction(
      ({ background, text }) => {
        const style = document.documentElement.style
        return (
          style.getPropertyValue("--app-background-color") === background &&
          style.getPropertyValue("--app-text-color") === text &&
          // Ark updates its editable fields after the theme variables change.
          // Wait for that render before sending the next keystroke.
          document
            .querySelector('[aria-label="Text color hex code"]')
            ?.value.toUpperCase() === text &&
          document
            .querySelector('[aria-label="Background color hex code"]')
            ?.value.toUpperCase() === background
        )
      },
      { background, text }
    )
  const darkMode = page.getByRole("checkbox", {
    name: "Dark mode",
    exact: true,
  })
  const backgroundPicker = page.getByRole("button", {
    name: "Background color",
    exact: true,
  })
  const textPicker = page.getByRole("button", {
    name: "Text color",
    exact: true,
  })
  const textHex = page.getByRole("textbox", { name: "Text color hex code" })
  const enterTextColor = async (value) => {
    // Ark schedules channel updates on animation frames after a reset or
    // preset selection. Let those finish before editing the same input.
    await textHex.click()
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        )
    )
    await textHex.fill(value)
    await textHex.press("Enter")
  }
  const automaticLabels = page.getByText("Automatic", { exact: true })
  await waitForColors("#2C2124", "#EFCDD6")
  await darkMode.press("Space")
  await waitForColors("#F8E9ED", "#4A2C36")
  await backgroundPicker.click()
  for (const name of ["Blue #DAE2F9", "Rose #FFD9DF", "Fuchsia #F7DAEF"]) {
    await page.getByRole("button", { name, exact: true }).waitFor()
  }
  await page
    .getByRole("button", { name: "Original #F8E9ED", exact: true })
    .click()
  await textPicker.click()
  await page
    .getByRole("button", { name: "Original #4A2C36", exact: true })
    .click()
  await enterTextColor("#4a2c36")
  check(
    (await automaticLabels.count()) === 2,
    "Choosing unchanged colors disabled Automatic"
  )
  await darkMode.press("Space")
  await waitForColors("#2C2124", "#EFCDD6")

  await backgroundPicker.click()
  await page
    .getByRole("button", { name: "Classic #1C1E22", exact: true })
    .click()
  await waitForColors("#1C1E22", "#C2C3CC")
  await backgroundPicker.click()
  await page
    .getByRole("button", { name: "Classic #1C1E22", pressed: true })
    .waitFor()
  await page
    .getByRole("button", { name: "Chrome default #1C1E22", pressed: false })
    .waitFor()
  await page.keyboard.press("Escape")
  await darkMode.press("Space")
  await waitForColors("#E3E3E3", "#474747")
  await darkMode.press("Space")
  await waitForColors("#1C1E22", "#C2C3CC")

  await backgroundPicker.click()
  for (const name of ["Rose #30191E", "Fuchsia #2B1A28"]) {
    await page.getByRole("button", { name, exact: true }).waitFor()
  }
  await page.getByRole("button", { name: "Blue #172030", exact: true }).click()
  await waitForColors("#172030", "#BEC6DC")
  await page.setViewportSize({ width: 780, height: 436 })
  await textPicker.click()
  await page
    .getByRole("button", { name: "Original #EFCDD6", exact: true })
    .waitFor()
  await page.getByRole("button", { name: "Aqua #B1CCC7", exact: true }).click()
  await waitForColors("#172030", "#B1CCC7")
  await page.setViewportSize({ width: 1440, height: 900 })
  await enterTextColor("#b1ccc7")
  await darkMode.press("Space")
  await waitForColors("#DAE2F9", "#324B48")
  check(
    (await automaticLabels.count()) === 2,
    "Selecting presets disabled Automatic"
  )
  await page.waitForFunction(() => {
    const title = document.querySelector('a[aria-label="Open Bookmark 0"] span')
    return title && getComputedStyle(title).color === "rgb(50, 75, 72)"
  })
  await darkMode.press("Space")
  await waitForColors("#172030", "#B1CCC7")
  await darkMode.press("Space")
  await waitForColors("#DAE2F9", "#324B48")

  await page
    .getByRole("button", { name: "Reset Text color to default" })
    .click()
  await waitForColors("#DAE2F9", "#3E4759")
  await enterTextColor("#b1ccc7")
  await waitForColors("#DAE2F9", "#B1CCC7")
  await darkMode.press("Space")
  await waitForColors("#172030", "#B1CCC7")
  await darkMode.press("Space")
  await waitForColors("#DAE2F9", "#B1CCC7")
  await backgroundPicker.click()
  await page
    .getByRole("button", { name: "Original #F8E9ED", exact: true })
    .click()
  await waitForColors("#F8E9ED", "#B1CCC7")
  await enterTextColor("#4a2c36")
  await waitForColors("#F8E9ED", "#4A2C36")
  check(
    (await automaticLabels.count()) === 2,
    "Returning to default colors did not restore Automatic"
  )
  await page
    .getByRole("button", { name: "Reset Main background to default" })
    .click()
  await waitForColors("#F8E9ED", "#4A2C36")
  await darkMode.press("Space")
  await waitForColors("#2C2124", "#EFCDD6")

  // Older settings could save a literal override for an unchanged default.
  await page.evaluate(() =>
    __fixture.storage.set({
      mainBackgroundColor: "#2c2124",
      mainTextColor: "#efcdd6",
    })
  )
  await backgroundPicker.click()
  await page
    .getByRole("button", { name: "Original #2C2124", exact: true })
    .press("Enter")
  await enterTextColor("#efcdd6")
  await darkMode.press("Space")
  await waitForColors("#F8E9ED", "#4A2C36")
  await page.evaluate(() =>
    __fixture.storage.set({ mainBackgroundColor: "#427AEB" })
  )
  await waitForColors("#427AEB", "#000000")
  await page.evaluate(() => __fixture.storage.set({ mainTextColor: "#FFFFFF" }))
  await waitForColors("#427AEB", "#FFFFFF")
  await darkMode.press("Space")
  await page.waitForFunction(() =>
    document.documentElement.classList.contains("dark")
  )
  await waitForColors("#427AEB", "#FFFFFF")
  await page
    .getByRole("button", { name: "Reset all settings", exact: true })
    .click()
  await waitForColors("#2C2124", "#EFCDD6")

  await page.getByRole("tab", { name: "General" }).click()
  await page
    .getByRole("checkbox", { name: "Open links in a new tab", exact: true })
    .press("Space")
  await page
    .getByRole("button", { name: "Close settings", exact: true })
    .click()
  await page
    .getByRole("dialog", { name: "Settings", exact: true })
    .waitFor({ state: "hidden" })
  check(
    (await page
      .getByRole("link", { name: "Open Bookmark 0", exact: true })
      .getAttribute("target")) === "_blank",
    "Shared link preference failed"
  )
  await page.getByRole("button", { name: "Open settings", exact: true }).click()
  await page
    .getByRole("button", { name: "Close settings", exact: true })
    .click()
  await page
    .getByRole("dialog", { name: "Settings", exact: true })
    .waitFor({ state: "hidden" })

  await page
    .getByRole("button", { name: "Add a speed dial or folder", exact: true })
    .click()
  await page.getByRole("dialog", { name: "Add an item", exact: true }).waitFor()
  check(
    await page
      .locator('input[name="title"]')
      .evaluate((el) => el === document.activeElement),
    "Lazy dialog lost initial focus"
  )
  await page.getByRole("button", { name: "Folder", exact: true }).click()
  await page
    .getByRole("searchbox", { name: "Folder icon", exact: true })
    .fill("rocket")
  await page.getByRole("button", { name: "Rocket", exact: true }).click()
  await page.locator('input[name="title"]').fill("Launch")
  await page.getByRole("button", { name: "Add folder", exact: true }).click()
  await page
    .getByRole("button", { name: "Open Launch folder", exact: true })
    .waitFor()
  check(
    await page
      .getByRole("button", { name: "Open Launch folder", exact: true })
      .locator("svg")
      .getAttribute("class")
      .then((c) => c.includes("lucide-rocket")),
    "Custom folder icon failed"
  )

  await page
    .getByRole("button", { name: "Actions for Work", exact: true })
    .click()
  const beforeCopy = (await metrics()).calls.getSubTree
  await page.getByRole("menuitem", { name: "Duplicate", exact: true }).click()
  await page
    .getByRole("button", { name: "Open Work (copy) folder", exact: true })
    .waitFor()
  await page.waitForTimeout(150)
  const afterCopy = await metrics()
  check(
    afterCopy.calls.getSubTree - beforeCopy === 2,
    "Copy should read the source once and refresh once"
  )
  await page
    .getByRole("button", { name: "Open Work (copy) folder", exact: true })
    .click()
  check(
    (await page.getByRole("link").count()) === 50,
    "Copied folder lost bookmarks"
  )
  await page.goBack()
  await page
    .getByRole("button", { name: "Open Launch folder", exact: true })
    .click()
  await page.evaluate(() =>
    __fixture.bookmarks.removeTree(
      __fixture.tree.children.find((item) => item.title === "Launch").id
    )
  )
  await page
    .getByRole("button", { name: "Open Work folder", exact: true })
    .waitFor()
  check(
    !(await page.getByRole("navigation", { name: "Folder path" }).count()),
    "Deleting the current folder did not return home"
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.screenshot({
    animations: "disabled",
    path: "output/playwright/performance-desktop.png",
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole("button", { name: "Open settings", exact: true }).click()
  await page.getByRole("dialog", { name: "Settings", exact: true }).waitFor()
  await page.screenshot({
    animations: "disabled",
    path: "output/playwright/performance-mobile.png",
  })
  const videoRequests = []
  await page
    .context()
    .route(/^https:\/\/www\.youtube(?:-nocookie)?\.com\//, async (route) => {
      videoRequests.push(route.request().url())
      await route.fulfill({
        contentType: "text/html",
        body: "Mock YouTube watch page",
      })
    })
  await page.goto("http://127.0.0.1:4173/update.html")
  await page
    .getByRole("heading", { name: "Release notes", exact: true })
    .waitFor()
  check(
    !(await metrics()).calls.getSubTree,
    "Release notes initialized the bookmark store"
  )
  const videoLinks = page.getByRole("link", { name: /^Watch on YouTube/ })
  const expectedVideoIds = ["3p1sT7XcKA8", "-EoPEjAIyec", "_elcX0A3V9I"]
  check(
    (await videoLinks.count()) === expectedVideoIds.length,
    "Release notes did not show all the video links"
  )
  for (const [index, videoId] of expectedVideoIds.entries()) {
    check(
      (await videoLinks.nth(index).getAttribute("href")) ===
        `https://www.youtube.com/watch?v=${videoId}`,
      `Release video link ${index + 1} points to the wrong video`
    )
  }
  check(
    (await page.locator("iframe").count()) === 0 && videoRequests.length === 0,
    "Release notes loaded an embedded player or contacted YouTube"
  )
  const [videoTab] = await Promise.all([
    page.waitForEvent("popup"),
    videoLinks.first().click(),
  ])
  await videoTab.getByText("Mock YouTube watch page").waitFor()
  check(
    videoTab.url() === `https://www.youtube.com/watch?v=${expectedVideoIds[0]}`,
    "Watch on YouTube did not open the selected video in a new tab"
  )
  await videoTab.close()
  check(errors.length === 0, `Browser errors: ${errors.join("; ")}`)
  return {
    initial,
    navigation,
    burst,
    checks:
      "Navigation, batching, import, settings, theme colors, focus, icons, duplication, history, deletion, and YouTube links passed",
  }
}
