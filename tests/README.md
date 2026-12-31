# Performance regression checks

For the detailed audit, explanations of each fix, and a workflow to reuse in
other projects, read [the performance guide](./PERFORMANCE.md).

Run the focused unit tests with Node.js 22.18+:

```sh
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
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory .output/chrome-mv3
```

In another terminal, from the project root:

```sh
mkdir -p output/playwright
npx --yes --package @playwright/cli playwright-cli -s=nsdeperf open about:blank
npx --yes --package @playwright/cli playwright-cli -s=nsdeperf run-code --filename tests/browser-checks.js
npx --yes --package @playwright/cli playwright-cli -s=nsdeperf close
```

Screenshots are saved under `output/playwright/`. The HTTP fixture cannot serve
Chrome's internal favicon endpoint, so blocked favicon resource errors are
expected; JavaScript exceptions fail the checks. A real installed-extension
smoke test is still needed to validate native browser API behavior and favicons.

## Installed-extension tests

These use disposable profiles. Make the Playwright Node package available to
Node, for example by setting `NODE_PATH` to a separate test installation's
`node_modules`. Install Playwright's Chromium or set `CHROMIUM_PATH` to a
compatible executable that allows loading unpacked extensions.

```sh
node tests/native-browser.cjs
RUNS=5 node tests/first-run-browser.cjs
npm run build:edge
BROWSER=edge CHROMIUM_PATH=/path/to/edge node tests/native-browser.cjs
```

Each first-run test opens eight extension pages concurrently and checks that a
single default folder is created and all eight see a shared bookmark. Set `BROWSER=edge` and `CHROMIUM_PATH` for the
Edge build of the first-run test.

The native suite switches between eight folders with repeating names 24 times in
two tabs. It checks reloads, stale editors, the destination of a new bookmark,
external folder deletion, recovery and the original collection. It also tests
external moves during an edit, recursive duplication and undo with nested
metadata, a burst of 80 source changes and resetting preferences without
altering the bookmark tree.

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
