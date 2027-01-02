// Exercise the built service worker with isolated bookmark and session APIs.
// Build Chrome first to include this integration check in npm test.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync, existsSync } from "node:fs"
import vm from "node:vm"

const worker = ".output/chrome-mv3/background.js"
test(
  "right-click saves honor the chosen source and distinguish link, page, duplicate and failed saves",
  { skip: !existsSync(worker) },
  async () => {
    const values = { sourceFolderId: "selected" }
    const events = {},
      saved = [],
      drafts = {},
      tabs = [],
      menus = []
    const root = { id: "selected", parentId: "1", title: "Work", children: [] }
    const chrome = {
      runtime: {
        id: "mock",
        onInstalled: { addListener() {} },
        getURL: (path) => "chrome-extension://mock" + path,
        getManifest: () => ({ version: "9" }),
      },
      contextMenus: {
        onClicked: { addListener: (fn) => (events.click = fn) },
        removeAll: async () => {
          menus.length = 0
        },
        create: (entry) => menus.push(entry),
      },
      i18n: { getMessage: (key) => key },
      storage: {
        onChanged: { addListener() {} },
        local: {
          get: async () => values,
          onChanged: { addListener: (fn) => (events.changed = fn) },
        },
        session: { set: async (data) => Object.assign(drafts, data) },
      },
      bookmarks: {
        get: async (id) => (id === root.id ? [root] : []),
        getSubTree: async () => [root],
        search: async () => [{ id: "old", parentId: "1", title: "default" }],
        create: async (item) => {
          saved.push(item)
          root.children.push({ ...item, id: String(saved.length) })
        },
      },
      tabs: { create: async (tab) => tabs.push(tab) },
    }
    const context = {
      fetch: async (url) => {
        assert.equal(url, "chrome-extension://mock/_locales/de/messages.json")
        return {
          ok: true,
          json: async () =>
            JSON.parse(
              readFileSync("public/_locales/de/messages.json", "utf8")
            ),
        }
      },
      browser: chrome,
      chrome,
      URL,
      crypto,
      console: { error() {}, warn() {} },
      setTimeout,
      clearTimeout,
    }
    vm.runInNewContext(readFileSync(worker, "utf8"), context)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(menus.length, 3)
    events.changed({ language: { newValue: "de" } })
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(menus.length, 3)
    assert.equal(
      menus[2].title,
      JSON.parse(readFileSync("public/_locales/de/messages.json", "utf8"))
        .addLink.message
    )
    events.changed({ language: { oldValue: "de" } })
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(menus[2].title, "addLink")
    const page = { title: "This page", url: "https://example.com/" }
    const link = {
      menuItemId: "addLink",
      linkUrl: "https://target.example/path",
    }
    await events.click(link, page)
    assert.equal(saved[0].url, link.linkUrl)
    assert.equal(saved[0].parentId, root.id)
    await events.click({ menuItemId: "addToSpeedDials" }, page)
    assert.equal(saved[1].title, page.title)
    assert.equal(saved[1].url, page.url)
    await events.click(link, page)
    assert.equal(saved.length, 2)
    assert.equal(Object.values(drafts)[0].duplicate, true)
    assert.ok(!tabs[0].url.includes("target.example"))
    values.sourceFolderId = "missing"
    await events.click(link, page)
    assert.equal(saved.length, 2)
    assert.equal(Object.values(drafts)[1].duplicate, false)
    delete values.sourceFolderId
    await events.click({ ...link, linkUrl: "https://other.example/" }, page)
    assert.equal(saved.at(-1).parentId, "old")
  }
)
