// Exercise the built service worker with isolated bookmark APIs.
// Build Chrome first to include this integration check in npm test.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync, existsSync } from "node:fs"
import vm from "node:vm"

const worker = ".output/chrome-mv3/background.js"
test(
  "right-click saves distinguish a link target from its page",
  { skip: !existsSync(worker) },
  async () => {
    const events = {},
      saved = [],
      menus = []
    const chrome = {
      runtime: {
        id: "mock",
        onInstalled: { addListener() {} },
        getURL: (path) => "chrome-extension://mock" + path,
      },
      contextMenus: {
        onClicked: { addListener: (fn) => (events.click = fn) },
        removeAll: async () => {},
        create: (entry) => menus.push(entry),
      },
      storage: {
        onChanged: { addListener() {} },
        local: { get: async () => ({}) },
      },
      bookmarks: {
        search: async () => [{ id: "old", parentId: "1", title: "default" }],
        create: async (item) => saved.push(item),
      },
    }
    const context = {
      browser: chrome,
      chrome,
      URL,
      console: { error() {}, warn() {} },
      setTimeout,
      clearTimeout,
    }
    vm.runInNewContext(readFileSync(worker, "utf8"), context)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(menus.length, 3)
    const page = { title: "This page", url: "https://example.com/" }
    const link = {
      menuItemId: "addLink",
      linkUrl: "https://target.example/path",
    }
    await events.click(link, page)
    assert.equal(saved[0].url, link.linkUrl)
    assert.equal(saved[0].parentId, "old")
    await events.click({ menuItemId: "addToSpeedDials" }, page)
    assert.equal(saved[1].title, page.title)
    assert.equal(saved[1].url, page.url)
  }
)
