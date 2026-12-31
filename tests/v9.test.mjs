import test from "node:test"
import assert from "node:assert/strict"
import { fitColumns, foldersFirstView } from "../src/utils/dialView.ts"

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
