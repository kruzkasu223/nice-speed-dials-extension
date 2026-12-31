<p align="center">
  <img src="public/icons/icon128.png" width="96" height="96" alt="Nice Speed Dials logo" />
</p>

<h1 align="center">Nice Speed Dials</h1>

<p align="center">
  Open your favorite sites from a new tab built on browser bookmarks.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/nice-speed-dials/igdancpfkcmgelecddchfeijbofdcnaa">
    <img src="readme/chrome.png" height="58" alt="Available in the Chrome Web Store" />
  </a>
  <a href="https://addons.mozilla.org/en-US/firefox/addon/nice-speed-dials/">
    <img src="readme/firefox.png" height="58" alt="Get the Firefox Add-on" />
  </a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/nice-speed-dials/bficopaolgfhkccfcnmfphkmnacekbil">
    <img src="readme/edge.png" height="58" alt="Get it from Microsoft Edge Add-ons" />
  </a>
</p>

Nice Speed Dials replaces the default new-tab page with a grid of links you
choose. Drag them into order, group them in folders, and customize the layout,
background, and text colors.

Each speed dial is a browser bookmark. You can edit the same links in your
browser's bookmark manager, and your browser can sync them between devices when
bookmark sync is enabled.

## Features

- Add, edit, copy, reorder, or delete a speed dial.
- Sort links into nested folders and move through them with breadcrumbs.
- Give each folder an icon from the built-in searchable library.
- Open every link in a folder, including links in its subfolders.
- Save the current page with **Add to Speed Dials** in the browser's right-click
  menu.
- Pick background and text presets based on Chrome's tab strip. Presets adapt
  when you switch between light and dark mode, and custom hex colors stay fixed.
- Upload a background image and customize the grid, dial size, corner radius,
  title visibility, and link behavior.
- Open the release notes with **What's new** and watch release videos on
  YouTube.
- Use the same bookmark-backed setup in Chrome, Firefox, or Edge.

## Finding and organizing dials

Press Tab to move focus from the address bar to the page. Use **/** to search
your Home folder and its descendants by title or URL, **A** to add, the arrow
keys to navigate, **Enter** to open and **Esc** to close search or go up a
folder. Turning off quick search also disables its shortcut.

Drag onto the center of a folder to move an item into it, or onto a parent
in the path to move it back out. The **Show folders first** setting changes
the display order without sorting the underlying bookmarks. **Fit columns to
window** keeps the configured column count as an upper limit.

## Bookmarks and privacy

By default, Nice Speed Dials uses this folder in your browser bookmarks:

```text
NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]
```

Switch to another writable bookmark folder in **Settings → General → Home folder**.
Switching only changes the local selection. Your bookmarks stay where they
are. The selected folder becomes the root for browsing, search and saving
pages or links from the context menu. **Remember last opened folder** can
start new tabs deeper inside that root. If your chosen folder disappears,
choose another folder or restore the default from Settings.

Edits and deletions change real bookmarks. After a deletion, **Undo** in
the same tab restores the latest item and its contents for 15 seconds.
Restored bookmarks get new IDs. Undo does not cover external edits, closing
the tab, or changing the source folder.

Every bookmark and folder inside the selected folder appears on the new-tab page. Changes made
through the browser's bookmark manager are reflected in the extension as well.

> [!IMPORTANT]
>
> Deleting the source folder in the browser also deletes its contents. The
> extension can recreate its default folder, but it cannot undo deletions made
> in the browser's bookmark manager.

Speed-dial bookmarks can sync through the browser's bookmark-sync feature. The
extension uses temporary access to the current tab's title and address when you
choose **Add to Speed Dials**. Visual preferences and custom folder icons are
kept in local extension storage. No Nice Speed Dials account is required, and
the project does not run a server that stores your bookmarks.

Firefox does not provide the favicon feature used by Chromium browsers. On
Firefox, Nice Speed Dials sends the hostname of each saved site to FaviconKit so
it can display that site's icon. The extension does not include analytics.

Read the full [privacy policy](PRIVACY.md).

## Browser support

| Browser | Manifest | Development             | Package            |
| ------- | -------- | ----------------------- | ------------------ |
| Chrome  | V3       | `yarn dev`              | `yarn zip`         |
| Firefox | V3       | `yarn dev:firefox`      | `yarn zip:firefox` |
| Edge    | V3       | Chrome-compatible build | `yarn zip:edge`    |

## Technology

- [SolidJS](https://www.solidjs.com/) and TypeScript for the application.
- [WXT](https://wxt.dev/) for extension entry points, development, and
  multi-browser builds.
- [Ark UI](https://ark-ui.com/) for accessible interface primitives.
- [Tailwind CSS](https://tailwindcss.com/) for styling and owned design tokens.
- `solid-dnd-directive` for drag-and-drop ordering.
- `lucide-solid` for interface and folder icons.
- Browser Bookmarks, Storage, Tabs, and Context Menus APIs for native browser
  integration.

## Architecture

```text
New-tab page
  └─ SolidJS components
      ├─ bookmark and folder store ──> Browser Bookmarks API
      ├─ settings store ─────────────> Extension local storage
      └─ modal and UI state

Background entry point
  └─ browser context menus ──────────> bookmarks and settings
```

The bookmark tree is the source of truth. The stores read it through browser
APIs and listen for bookmark changes made inside or outside the extension.

## Local development

### Requirements

- A modern version of Node.js
- [Yarn Classic](https://classic.yarnpkg.com/) 1.x
- Chrome, Firefox, or Edge

### Set up

```sh
git clone https://github.com/kruzkasu223/nice-speed-dials-extension.git
cd nice-speed-dials-extension
yarn install
yarn dev
```

Use `yarn dev:firefox` instead when developing in Firefox. WXT watches the
source files and rebuilds the extension. Automatic browser launch is disabled,
so load `.output/chrome-mv3` or `.output/firefox-mv3/manifest.json` through the
browser's extension-development page.

Development builds use a separate bookmark folder so they do not interfere with
the published extension:

```text
DEV_NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]
```

### Load a production build manually

For Chrome or Edge:

1. Run `yarn build`.
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select `.output/chrome-mv3`.

For Firefox:

1. Run `yarn build:firefox`.
2. Open `about:debugging#/runtime/this-firefox`.
3. Choose **Load Temporary Add-on**.
4. Select `.output/firefox-mv3/manifest.json`.

## Available commands

| Command              | Purpose                           |
| -------------------- | --------------------------------- |
| `yarn prepare`       | Generate WXT project files        |
| `yarn dev`           | Start Chrome development mode     |
| `yarn dev:firefox`   | Start Firefox development mode    |
| `yarn build`         | Create a production Chrome build  |
| `yarn build:firefox` | Create a production Firefox build |
| `yarn zip`           | Package the Chrome extension      |
| `yarn zip:firefox`   | Package the Firefox extension     |
| `yarn zip:edge`      | Package the Edge extension        |
| `yarn zip:all`       | Package Chrome, Firefox, and Edge |
| `yarn format`        | Format the project with Prettier  |

Generated files are written to `.wxt` and `.output`. They are not source files
and should not be committed.

## Project structure

```text
src/
├── components/       Application and reusable UI components
├── entrypoints/      WXT new-tab and background entry points
├── stores/           Bookmarks, folders, settings, and modal state
├── index.css         Tailwind entry point and shared design tokens
└── utils/            Shared utility functions
```

Static extension assets live in `public`. WXT and Tailwind CSS are configured
from files in the repository root. Store copy is in `DESCRIPTION.md`; release
notes are in `CHANGELOG.md`.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

- [Report a bug](https://github.com/kruzkasu223/nice-speed-dials-extension/issues/new)
- [Request a feature](https://github.com/kruzkasu223/nice-speed-dials-extension/issues/new)
- [View the changelog](CHANGELOG.md)

<!-- ## Roadmap

- Import and export speed dials.
- Continue improving keyboard and assistive-technology support.
- Add more organization and customization options based on user feedback. -->

## License

Nice Speed Dials is licensed under the
[GNU General Public License v3.0 only](LICENSE).
