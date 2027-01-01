# Browser and performance regression checks

For the detailed audit, explanations of each fix, and a workflow to reuse in
other projects, read [the performance guide](./PERFORMANCE.md).

Build first so the context-menu test runs against the compiled service worker.
The test runner requires Node.js 22.18 or newer.

```sh
npm run build
npm test
npm run typecheck
```

The browser checks use the production build and an in-memory browser API
fixture. They never access your actual bookmarks or extension settings. They
verify lazy loading, constant storage listener counts, cached navigation,
retained dial DOM, event batching, imports, settings, dialog focus, custom
icons, folder duplication, history, and deletion recovery. The appearance checks
cover theme-aware presets, fixed hex colors, and individual and full resets. The
release-notes checks verify that the page opens without contacting YouTube and
that **Watch on YouTube** opens the selected video in a new tab.

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory .output/chrome-mv3
```

In another terminal, from the project root:

```sh
mkdir -p output/playwright
for suite in browser-checks v9-browser recovery-browser drag-browser locale-browser; do
  npx --yes --package @playwright/cli playwright-cli -s="$suite" open about:blank
  npx --yes --package @playwright/cli playwright-cli -s="$suite" run-code --filename "tests/$suite.js"
  npx --yes --package @playwright/cli playwright-cli -s="$suite" close
done
```

Each suite needs a fresh session because its startup script seeds its own
bookmark tree. Check for a Result in each run. The HTTP fixture cannot serve
Chrome's internal favicon endpoint. Expect failed icon requests and errors from
the deliberate missing-folder cases. Screenshots go to `output/playwright/`.

- The v9 suite covers keyboard conflicts, search, source switching, missing and
  protected folders, failed writes, undo, folder layouts and wallpaper effects.
- The recovery suite injects failures while choosing a folder, deleting, copying
  and restoring. It tests an unrelated bookmark added during a failed copy,
  retries, double submits, duplicate confirmation and successive deletes. Allow
  the full 15 seconds for the real undo timeout.
- The drag suite uses pointer input for moving, reordering and the drag lock.
- The locale suite opens all five sections at widths of 390 and 1366 px in all
  20 languages. It checks for overflow, clipped switches, accessible icon tabs,
  localized tooltips, labels, header separation and right-to-left layout. It
  also checks keyboard navigation, resizing at the sidebar breakpoint, the
  duplicate warning and search. Check translation quality separately with
  speakers of the language.

## Installed-extension tests

These use disposable profiles. Make the Playwright Node package available to
Node, for example by setting `NODE_PATH` to a separate test installation's
`node_modules`. Install Playwright's Chromium or set `CHROMIUM_PATH` to a
compatible executable that allows loading unpacked extensions.

```sh
node tests/native-browser.cjs
node tests/native-language.cjs
RUNS=5 node tests/first-run-browser.cjs
# Linux Chromium with installed locale packs
node tests/native-locales.cjs
npm run build:edge
BROWSER=edge CHROMIUM_PATH=/path/to/edge node tests/native-browser.cjs
V8_DIR=/path/to/unpacked-v8-chrome node tests/upgrade-browser.cjs
```

Each first-run test opens eight extension pages concurrently and checks that a
single default folder is created and all eight see a shared bookmark. The native
locale test checks actual Chrome UI languages, substitution values and regional
fallbacks in fresh processes. The language selector test switches all 20
languages with two open tabs and an unsaved draft, then checks persistence
and both reset controls. Set `BROWSER=edge` and `CHROMIUM_PATH` for the
Edge build of the first-run test.

The native suite switches between eight folders with repeating names 24 times in
two tabs. It checks reloads, stale editors, the destination of a new bookmark,
external folder deletion, recovery and the original collection. It also tests
external moves during an edit, recursive duplication and undo with nested
metadata, a burst of 80 source changes and resetting preferences without
altering the bookmark tree.

The upgrade test needs a trusted unpacked v8 Chrome release. It loads v8 and v9
at the same temporary path and checks bookmark IDs, the remembered folder,
icons, layouts, background image, other preferences and icon fallback.

## Historical measurements

The v7 performance measurements used the fixture with 100 root bookmarks and one
folder containing 50 bookmarks.

| Measurement                                        |   Before |  After |
| -------------------------------------------------- | -------: | -----: |
| Initial new-tab JavaScript, uncompressed           | 1,137 KB | 254 KB |
| Initial storage reads                              |      149 |     34 |
| Initial storage listeners                          |      131 |     16 |
| Listeners after three folder round trips           |      584 |     16 |
| Full tree reads for those six navigations          |        6 |      0 |
| Full tree reads for 100 simultaneous change events |      100 |      1 |
| Listeners after navigation plus the event burst    |   10,684 |     16 |

The initial JavaScript measurement is for default folder icons. Custom icons
load the separate catalog when first needed. Code splitting reduces startup
work; total installed JavaScript remains roughly unchanged. Resource timing may
report zero bytes for cached local resources; use production file sizes when
comparing bundle bytes.
