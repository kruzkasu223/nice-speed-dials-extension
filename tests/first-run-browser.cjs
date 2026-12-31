// Test simultaneous first launches using a new, empty profile on each run.
const { chromium } = require("playwright")
const path = require("node:path")
const assert = require("node:assert/strict")
async function run() {
  const ext = path.resolve(
    process.env.BROWSER === "edge" ? ".output/edge-mv3" : ".output/chrome-mv3"
  )
  const ctx = await chromium.launchPersistentContext("", {
    headless: true,
    channel: "chromium",
    locale: "en-US",
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
  })
  try {
    const worker =
      ctx.serviceWorkers()[0] ??
      (await ctx.waitForEvent("serviceworker", { timeout: 8000 }))
    const pages = await Promise.all(
      Array.from({ length: 8 }, () => ctx.newPage())
    )
    const url = new URL("newtab.html", worker.url()).href
    const roots = () =>
      worker.evaluate(() =>
        chrome.bookmarks.search({
          title: "NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]",
        })
      )
    const errors = []
    pages.forEach((p) => p.on("pageerror", (e) => errors.push(e.message)))
    assert.equal((await roots()).length, 0)
    await Promise.all(pages.map((p) => p.goto(url)))
    await Promise.all(
      pages.map((p) =>
        p.getByText("This folder is empty").waitFor({ timeout: 8000 })
      )
    )
    const folders = await roots()
    assert.equal(
      folders.length,
      1,
      "Concurrent startup created duplicate roots"
    )
    await worker.evaluate(
      (parentId) =>
        chrome.bookmarks.create({
          parentId,
          title: "Shared",
          url: "https://example.org/",
        }),
      folders[0].id
    )
    await Promise.all(
      pages.map((p) =>
        p.getByRole("link", { name: "Open Shared" }).waitFor({ timeout: 8000 })
      )
    )
    assert.equal((await roots()).length, 1)
    assert.deepEqual(errors, [])
  } finally {
    await ctx.close()
  }
}
;(async () => {
  for (let i = 0; i < Number(process.env.RUNS ?? 5); i++) {
    await run()
    console.log("Fresh profile", i + 1, "passed on eight tabs")
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
