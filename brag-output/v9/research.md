# Creative and product notes

## Why the film starts with a new tab

Ctrl+T is the fastest way to show where the extension lives. The first grid already has recognizable favorites. Opening Work and then Dev docs establishes a hierarchy the viewer will recognize when the folder launches six tabs. The same folder reappears in the keyboard example and in the layout sequence.

The right-click shots share a simple question. What happens if the useful thing is a link on the page? The film saves ArchWiki first, then saves kruz.me directly. The new dial, cursor and window stay in position across the boundary. From 00:24 to 00:42, the link moves into Work and all six tabs open from the Dev docs menu.

## References

| Source | Decision |
| --- | --- |
| [v7 composition brief](../v7/composition-brief.md), [v7 plan](../v7/brag-plan.md) and [v8 cover](../v8/images/buy-me-a-coffee-cover-1600x400.jpg) | Retain warm paper, plum, rose, Instrument Serif and DM Sans. Carry forward the developer links, the six-tab action and the wide cover format. |
| [Blood](https://blood-lang.org/), [Bloodshot](https://github.com/anomalyco/bloodshot) and [the pinned example films](https://github.com/anomalyco/bloodshot/blob/a4ad8321fb685638162e38f2cd6b572f6c2b6d7e/docs/films.md) | A material study can make a mark memorable. The key geometry, lighting, camera and mechanical response are original. Bloodshot also draws the interface motion, type and artwork and places the interaction sounds. |
| [Raycast’s introduction](https://www.raycast.com/faq) and [Arc’s quick tour](https://www.youtube.com/watch?v=sKUdS1LUzhs) | Begin with a single keyboard action, then divide the tour into chapters that also work as individual clips. |
| [Speed Dial 2](https://www.speeddial2.com/) and [Yet Another Speed Dial](https://yetanotherspeeddial.com/) | Explain the bookmark relationship explicitly. Work and five site icons fly into the browser list. Moving MDN Docs up two rows shows the reverse direction when the dials change position. |

The demo library includes SolidJS, WXT, Tailwind CSS, Vite, Ark UI, Lucide, ArchWiki, MDN, TypeScript and kruz.me. The [capture script](composition/capture.cjs) uses [local site fixtures](composition/demo-sites.cjs) to reproduce domains, nesting and favicon responses. It uses an isolated profile with seeded bookmarks.

## Timing and visual references

- The [tab strip](composition/assets/chrome-tabs.png) comes from a separate Chromium window at 3× scale. Seven local fixtures supply the names and favicons. [The color pass](composition/tab-colors.cjs) gives the rail and active tab two shades of plum. The active tab stays put while the six background tabs open in sequence. The camera moves over the full-height Work view to keep the breadcrumb and dial corners intact. At the closest point, four 7× captures show the dial, hover, menu and highlighted command. The pointer lands to the right of the label.
- The four-second keyboard example leaves ten seconds each for the folder launch and responsive layout. At 58.5 seconds, the General drawer cycles through the [20 languages](composition/languages.json) at four per second. Each frame shows the translated settings and selected language. The selector stays in place even when the Home folder note wraps onto a third line. At 63.5 seconds it returns to Automatic.
- A single 120 BPM score connects all eleven chapters. The review passage has no interface sounds. The closing fade starts at 83.25 seconds and settles into silence before the film ends.

## Reviews and store figures

The [Chrome Web Store reviews](https://chromewebstore.google.com/detail/nice-speed-dials/igdancpfkcmgelecddchfeijbofdcnaa/reviews?hl=en) supply two five-star excerpts. Helen describes ease of use and Tanya describes speed and simplicity. Only their first names appear. No reviewer profile links, review identifiers, avatars or dates accompany the quotes.

The [store listing](https://chromewebstore.google.com/detail/nice-speed-dials/igdancpfkcmgelecddchfeijbofdcnaa?hl=en) displayed 4.6 stars, 40 ratings and 1K users when checked on 1 January 2027. The campaign uses the maintainer’s wording of 1,000+ users. The aggregate is separate from each individual rating. Refresh the shared proof line in [closing.blood](composition/fluorine/closing.blood) if the figures change, then render K, the screenshots and both promo sizes again.

## Product checks

The [feature guide](../../README.md), [changelog](../../CHANGELOG.md), [privacy policy](../../PRIVACY.md) and [background menu code](../../src/entrypoints/background.ts) ground the claims.

- Switching Home leaves existing bookmarks in place. Edits affect the browser bookmarks themselves. The capture checks that both right-click examples are absent from the selected Home tree before adding them.
- Keyboard shortcuts require focus on the new tab. With quick search enabled, / can find nested items in Home. The demonstration lasts about four seconds in F.
- Fitting columns to a window can shrink the grid without changing its configured column count. Showing folders first preserves bookmark order. A fresh capture checks the settings button and breadcrumb stay aligned at 420 × 600 CSS pixels.
- A [local playback test](composition/check-product.cjs) invokes the real “Open all in new tabs” action on six local pages. A second check moves MDN Docs in a disposable browser profile and verifies that the open extension grid follows the new order.
- Bookmark sync depends on the browser. Home selection, folder icons, language and styling are local. The privacy statement refers to the extension. Site requests and browser services can still use the network.
- The Chromium bundle contains the current toolbar and breadcrumb layout. Its manifest still has version 8. The film omits any claim about when a particular build reaches the stores.

## Using the artwork

[Chrome’s image guide](https://developer.chrome.com/docs/webstore/images) and [listing requirements](https://developer.chrome.com/docs/webstore/program-policies/listing-requirements) informed the separate sets. The five store screenshots show the extension in use. The [Home folder promo](images/home-folder-1280x600.png) shows the actual picker and keeps the note about changes to browser bookmarks visible. The two promo tiles are wordless. Reserve the review-bearing 1280 × 600 and 1280 × 800 artwork for campaign placements that permit testimonials and store metrics.

[YouTube’s encoding guidance](https://support.google.com/youtube/answer/1722171?hl=en) informed the 16:9 progressive H.264, BT.709 color and stereo AAC settings. Both masters use 60 fps. Use the 4K master for uploads that support it and the HD preview for quick review. [Video instructions](README.md#get-the-video) cover both exports.
