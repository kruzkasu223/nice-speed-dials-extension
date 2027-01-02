# Edit the Nice Speed Dials film

[Fluorine](fluorine/main.blood) draws the film and campaign artwork in Blood. [Key light](keylight.blood) is a second Bloodshot program for the 3D key press. FFmpeg joins their rendered sections, adds AAC audio and writes the chapter marks. Run the commands below from `brag-output/v9`.

## Get the 4K film

Run these commands from `brag-output/v9`. To recover the approved export from a saved copy, run `composition/video.sh`. It reads `~/Videos/v9/nice-speed-dials-v9-4k.mp4` by default. To use another location, run `NSD_4K_MASTER="/path/to/file.mp4" composition/video.sh`. The script checks the copy against the [recorded SHA-256](verification.md#master-file-checksums) before installing it. It leaves the saved file untouched.

For a new render, use `composition/video.sh --render`. This builds the 4K master from the Bloodshot sources and saved graphics, mixes the score, and checks the result. It replaces the local 4K output. It skips the HD film, artwork exports and captions. The first render needs the toolchain below and time for the 3D key animation and all 5,280 frames. Keep `.work/` for faster reruns. If you edit the key geometry, remove its old trace cache as described below.

If all 4K sections and the soundtrack from a previous render are still in `.work/` and the edit is unchanged, `UHD=1 node composition/finish.cjs master` remuxes those sections without rendering any frames.

Run `node composition/captions.cjs` to generate the English WebVTT file for either resolution. The video and optional ZIP exports are ignored by Git.

## Toolchain

The reference system is Linux x86-64 with Vulkan, Bash, Clang, glslc, FFmpeg with libx264, ImageMagick 7, zip, unzip, tar, curl and Node. See [Bloodshot’s Linux build dependencies](https://github.com/anomalyco/bloodshot/blob/a4ad8321fb685638162e38f2cd6b572f6c2b6d7e/docs/setup.md#linux-headless) for the system libraries and development headers. This render used FFmpeg 9.1. The Blood tool warns about optimizations in Clang 23.1.5. Use a fixed Clang version if available and set `BLOOD_CC` to its executable.

[setup.sh](setup.sh) verifies the downloaded Bloodshot and wgpu-native archives. The pinned studio launcher installs its matched compiler and packages. Media, tools and intermediate files stay inside v9, apart from the compiler’s private cache in `$HOME/.cache/blood-nsd-v9` or `BLOOD_CACHE_DIR`. Nothing runs an extension build. On other platforms use [upstream setup](https://github.com/anomalyco/bloodshot/blob/a4ad8321fb685638162e38f2cd6b572f6c2b6d7e/docs/setup.md) for the same revision inside `.work/studio`.

| Component | Pin |
| --- | --- |
| [Bloodshot](https://github.com/anomalyco/bloodshot/tree/a4ad8321fb685638162e38f2cd6b572f6c2b6d7e) | `a4ad8321fb685638162e38f2cd6b572f6c2b6d7e` |
| [Blood](https://github.com/anomalyco/blood/tree/c28f09053cb2fdabfd3bd6ee6aa8222ad3614309) | `0.0.30`, `c28f09053cb2fdabfd3bd6ee6aa8222ad3614309` |
| [wgpu-native](https://github.com/gfx-rs/wgpu-native/releases/tag/v29.0.1.1) | `v29.0.1.1` |

## Render from source

The supplied [browser images](assets), [favicon fixtures](icons), [font files](fonts) and original [music](audio/score.flac) are sufficient. No live websites are required after tool setup. The complete build below creates both films, the English captions and 16 image originals. It stores temporary renders, downloaded tools and test results in `.work/`.

```sh
composition/setup.sh
composition/build.sh keylight
composition/keyshot.sh
UHD=1 composition/keyshot.sh
composition/build.sh fluorine
composition/mattes.sh
composition/audio.sh
composition/shots.sh
UHD=1 composition/shots.sh
node composition/finish.cjs master
UHD=1 node composition/finish.cjs master
composition/plates.sh
node composition/captions.cjs
```

- [keyshot.sh](keyshot.sh) traces six one-second sections at 32 samples per pixel. Linux UHD uses individual stills and an FFmpeg encode to avoid incomplete GPU readback. It resumes existing frames in `.work/uhd/trace`. If geometry, lighting or the camera changes, move that cache aside before tracing again. Run `composition/keyshot.sh cover` to refresh the 72-sample frame used for the poster and artwork.
- [mattes.sh](mattes.sh) bakes transparent dial crops and the paired bookmark illustration. Rerun after changes to the source dials or [closing scene](fluorine/closing.blood). The provided 2× product screenshots retain the real corner radii.
- [shots.sh](shots.sh) caches short renders by executable and asset hash. Pass starting seconds to redo specific sections, for example `composition/shots.sh 54 72 80` and `UHD=1 composition/shots.sh 54 72 80` for H, J and K. The title after the 3D key starts at 14. Use `FRESH=1` to bypass the segment cache. Reassemble both masters after changes.
- [plates.sh](plates.sh) exports the 16 image files to [images](../images/). The two Home folder sizes use the real picker in [home-panel.png](assets/home-panel.png).

After verifying the release, you can remove `.work/`. A later full rebuild starts with `composition/setup.sh`. For a partial rerender, keep the build cache until both films are assembled and checked.

### Optional review exports

For separate chapter clips, run `node composition/finish.cjs demos` while the HD sections and soundtrack are still cached. To recreate the full review player with working download links, follow with `composition/board.sh`, `node composition/package.cjs` and `node composition/contact.cjs`, in that order. The player generator uses the extension workspace’s Tailwind dependency.

## Update credits or the store figures

The single `proof` function in [closing.blood](fluorine/closing.blood) draws the aggregate line for K and both [campaign sizes](fluorine/promo.blood). The two first-name credits also appear in the review scene, both campaign sizes and the [descriptive captions](captions.cjs). Keep reviewer names to first names and omit personal links, dates and avatars.

If the review copy or store numbers change, update the source and captions, then rerender sections 64 and 80 at both resolutions. Reassemble the masters, regenerate the artwork and captions, and run the release checks. Start with a full build if the other sections are no longer cached.

## Recapture the product

The film uses a disposable Playwright profile. [capture.cjs](capture.cjs) checks `../../.output/chrome-mv3` for the Nice Speed Dials new-tab override and the compiled breadcrumb and toolbar fixes. The local manifest still reports version 8. The [v7 plan](../../v7/brag-plan.md) supplies the site examples. The script serves local favicon fixtures, seeds both bookmark collections, checks the example links are new in the selected Home folder and verifies the 420-pixel toolbar alignment.

Use a Playwright-compatible Chromium build with extension support. To test E and J against the loaded extension, run `source composition/env.sh` and `node composition/check-product.cjs`. That check uses six pages served on loopback and a disposable bookmark tree. It verifies the active tab, order of the background tabs and live update after a reorder. Set `CHROMIUM_PATH` and `NODE_PATH` if your executable and Playwright module live elsewhere. To inspect a new capture without overwriting the 79 reference PNGs, use a separate destination.

```sh
source composition/env.sh
CAPTURE_DIR=.work/recapture node composition/capture.cjs
LANGUAGES_ONLY=1 CAPTURE_DIR=.work/languages node composition/capture.cjs
CAPTURE_DIR=.work/tabs composition/capture-tabs.sh
```

The full pass captures most product views at 2×. The close-up in E uses four 7× crops of the same Work grid, from the unselected dial to the highlighted menu command. Both passes check the [language list](languages.json) against the loaded build. The language pass captures the translated General drawer at 5× in a disposable profile with Development selected as Home. ImageMagick reserves a third line of space beneath shorter Home notes so the selector stays aligned. H shows one selection every 15 frames in menu order, then returns to Automatic for 30 frames.

The optional [tab capture](capture-tabs.sh) needs Sway with the headless backend, grim, ImageMagick and the Playwright Chromium executable. The reference used Chromium 158.0.8127.18. The script starts a private Wayland display and a disposable browser profile. [The capture program](capture-tabs.cjs) loads [the same six site fixtures](demo-sites.cjs) as the Dev docs folder. [The palette pass](tab-colors.cjs) maps the neutral Chromium colors to plum and writes the 3× tab row to [chrome-tabs.png](assets/chrome-tabs.png). Keep the fill colors in `tab_rail` aligned with that palette. Check the crop, close buttons and separators if you change browser versions. The strip coordinates live in [organize.blood](fluorine/organize.blood).

Bloodshot animates the pointer, abbreviated browser right-click menus, captured tab strip and bookmark diagram. It enlarges the real new tab, dialogs and extension menus. [paper.cjs](paper.cjs) regenerates the cream, plum and violet backdrops and the folded wallpaper. If the wallpaper changes, run it before the capture.

## Assets

- [DM Sans](https://github.com/googlefonts/dm-fonts) and [Instrument Serif](https://github.com/googlefonts/Instrument-Serif) use static TTFs derived from the v7 font files. See [the DM Sans license](fonts/DM-Sans-OFL.txt) and [the Instrument Serif license](fonts/Instrument-Serif-OFL.txt). The studio provides Anton and IBM Plex Mono.
- The flat logo is the extension’s mark. The example site icons use existing v7 assets, [Lucide](https://lucide.dev/), [Simple Icons](https://simpleicons.org/) for Arch Linux, and site favicons for TypeScript and kruz.me. They illustrate saved bookmarks.
- The first cut’s original Sound recording is in [score.flac](audio/score.flac). [audio.sh](audio.sh) balances the quieter introduction, softens the upper midrange and fades the track from 83.25 to 87.72 seconds. [sound.blood](fluorine/sound.blood) times the key press, saves, folder drop, six tab openings, language changes and bookmark moves against the 120 BPM score. The 64–72 second review passage has no interface sounds. There is no voice-over.
- [Research and release notes](../research.md) record feature scope, references and the store snapshot.

## Verification

Run `node composition/verify.cjs` for a quick check of the project, local links, artwork, chapter times and caption cues. With no MP4s present it checks the source and images only. It verifies any local masters against the [release checksums](verification.md) or their Bloodshot results, and checks the WebVTT file if present. This check uses Node, ImageMagick and, for video, FFmpeg and FFprobe.

To write a new release report, generate both masters and captions, install Tesseract with English data and run the following from `brag-output/v9`.

```sh
composition/qa.sh
node composition/verify.cjs --report
```

[qa.sh](qa.sh) runs Bloodshot’s strict small-patch picture and audio checks on the available local masters. It reuses a result only when the video checksum matches. Use `FRESH=1 composition/qa.sh` to repeat both decodes.

[verify.cjs](verify.cjs) requires matching Bloodshot results to write the report. [check-motion.cjs](check-motion.cjs) checks the D–E transition, rounded corners, tab colors, all 20 language selections, the bookmark reorder and the final fade. [check-credits.cjs](check-credits.cjs) reads the eight first-name credits in the two films and the two campaign graphics, then checks both Blood sources.
