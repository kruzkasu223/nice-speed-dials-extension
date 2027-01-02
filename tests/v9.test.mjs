import test from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import {
  dropZone,
  fitColumns,
  foldersFirstView,
  findDials,
} from "../src/utils/dialView.ts"

test("all locales match the English UI keys and substitution counts", () => {
  const path = "public/_locales/"
  const load = (locale) =>
    JSON.parse(readFileSync(path + locale + "/messages.json", "utf8"))
  const keys = load("en")
  const locales = readdirSync(path)
  assert.equal(locales.length, 20)
  assert.ok(locales.includes("zh_TW"))
  assert.ok(!locales.includes("fa"))
  for (const locale of locales) {
    const messages = load(locale)
    assert.equal(messages.languageCode.message, locale.replace("_", "-"))
    assert.deepEqual(
      Object.keys(messages).sort(),
      Object.keys(keys).sort(),
      locale
    )
    for (const [key, row] of Object.entries(messages)) {
      assert.ok(row.message.trim(), locale + " " + key)
      assert.equal(
        row.message.split("$value$").length,
        keys[key].message.split("$value$").length,
        locale + " " + key
      )
      assert.deepEqual(row.placeholders, keys[key].placeholders)
    }
  }
})

test("responsive columns honor all preferences across dial sizes and window widths", () => {
  for (let preferred = 1; preferred <= 40; preferred++) {
    for (let size = 40; size <= 200; size += 4) {
      for (let width = 260; width <= 4096; width += 17) {
        const cols = fitColumns(preferred, size, width)
        assert.ok(cols >= 1 && cols <= preferred)
        assert.ok(cols * size + (cols - 1) * 8 + 32 <= width)
        assert.ok(
          cols === preferred || (cols + 1) * size + cols * 8 + 32 > width
        )
      }
    }
  }
})

test("folders-first is stable and never mutates the real bookmark order", () => {
  const entries = Array.from({ length: 1000 }, (_, i) =>
    Object.freeze({
      id: String(i),
      title: String(i),
      index: i,
      ...(i % 3 ? { url: "https://example.org/" + i } : {}),
    })
  )
  const view = foldersFirstView(Object.freeze(entries))
  assert.equal(view.length, entries.length)
  assert.deepEqual(view, [
    ...entries.filter((n) => !n.url),
    ...entries.filter((n) => n.url),
  ])
  assert.ok(entries.every((node, index) => node.index === index))
})

test("quick search handles nested folders, URL terms, accents, separators and large libraries", () => {
  const root = {
    title: "Home",
    children: [
      {
        title: "Café",
        children: [
          {
            title: "Finance",
            children: Array.from({ length: 10000 }, (_, i) => ({
              title: "Ledger " + i,
              url: "https://s.example/" + i,
            })),
          },
        ],
      },
      { title: "家", children: [] },
      { title: "Ledger", type: "separator" },
    ],
  }
  assert.equal(findDials(root, "cafe", "Home").length, 1)
  assert.equal(findDials(root, "家", "Home").length, 1)
  assert.equal(findDials(root, "ledger", "Home").length, 10000)
  const results = findDials(root, "LEDGER example/9675", "Home")
  assert.equal(results.length, 1)
  assert.equal(results[0].path, "Home / Café / Finance")
  assert.equal(findDials(root, "no such dial", "Home").length, 0)
})

test("only a folder center accepts a move inside and each corner respects reading order", () => {
  for (const rtl of [false, true]) {
    assert.equal(dropZone(0.5, 0.5, true, rtl), "inside")
    assert.notEqual(dropZone(0.5, 0.5, false, rtl), "inside")
    for (const x of [0.05, 0.95]) {
      for (const y of [0.05, 0.5, 0.95]) {
        assert.equal(
          dropZone(x, y, true, rtl),
          x < 0.5 !== rtl ? "before" : "after"
        )
      }
    }
    for (const y of [0.05, 0.95])
      assert.notEqual(dropZone(0.5, y, true, rtl), "inside")
  }
})
