// Both builds run in a disposable profile. Use a trusted, unpacked release.
const { chromium } = require("playwright")
const path = require("node:path")
const os = require("node:os")
const fs = require("node:fs")
const assert = require("node:assert/strict")
;(async () => {
  const v8 = process.env.V8_DIR
  assert(v8, "Set V8_DIR to an unpacked v8 Chrome release")
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(v8, "manifest.json"), "utf8")).version,
    "8"
  )
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nsd-upgrade-"))
  try {
    const ext = path.join(tmp, "extension")
    const profile = path.join(tmp, "profile")

    let state
    for (const version of ["8", "9"]) {
      // Keep the unpacked path stable so both releases use the same extension ID.
      if (version === "9") fs.rmSync(ext, { recursive: true })
      fs.cpSync(
        version === "8" ? v8 : path.resolve(".output/chrome-mv3"),
        ext,
        { recursive: true }
      )
      const ctx = await chromium.launchPersistentContext(profile, {
        headless: true,
        locale: "en-US",
        channel: "chromium",
        executablePath: process.env.CHROMIUM_PATH,
        args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
      })
      try {
        const worker =
          ctx.serviceWorkers()[0] ??
          (await ctx.waitForEvent("serviceworker", { timeout: 8000 }))
        assert.equal(
          await worker.evaluate(() => chrome.runtime.getManifest().version),
          version
        )
        const p = await ctx.newPage()
        p.setDefaultTimeout(6000)
        const url = worker.url().replace("background.js", "newtab.html")
        if (version === "8") {
          await p.goto(url)
          await p.getByText("This folder is empty").waitFor()
          state = await worker.evaluate(async () => {
            const [root] = await chrome.bookmarks.search({
              title: "NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]",
            })
            const f = await chrome.bookmarks.create({
              parentId: root.id,
              title: "Project",
            })
            const b = await chrome.bookmarks.create({
              parentId: f.id,
              title: "Keep me",
              url: "https://example.org/",
            })
            const values = {
              gridColumns: 5,
              dialSize: 125,
              folderIcons: { [f.id]: "Star" },
              folderLayouts: { [f.id]: { columns: 3 } },
              mainBackgroundColor: "#101010",
              mainBackgroundImage:
                "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%3E%3C/svg%3E",
              rememberLastFolder: true,
              lastOpenedFolderId: f.id,
            }
            await chrome.storage.local.set(values)
            return { root: root.id, f: f.id, b: b.id, values }
          })
          await p.getByRole("button", { name: "Open Project folder" }).click()
          await p.getByRole("link", { name: "Open Keep me" }).waitFor()
        } else {
          await p.goto(url)
          await p.getByRole("link", { name: "Open Keep me" }).waitFor()
          const after = await worker.evaluate(async () => ({
            roots: await chrome.bookmarks.search({
              title: "NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]",
            }),
            items: await chrome.bookmarks.search({ title: "Keep me" }),
            values: await chrome.storage.local.get(),
          }))
          assert.equal(after.roots.length, 1)
          assert.equal(after.roots[0].id, state.root)
          assert.equal(after.items[0].id, state.b)
          for (const [k, v] of Object.entries(state.values))
            assert.deepEqual(after.values[k], v, k)
          await p.locator("[data-monogram]").waitFor()
          assert.equal(after.items[0].parentId, state.f)
          console.log(
            "v8 to v9 bookmark, layout, wallpaper and missing favicon checks passed"
          )
        }
      } finally {
        await ctx.close()
      }
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
