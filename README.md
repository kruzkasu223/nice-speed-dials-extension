<p align="center">
  <img src="public/icons/icon128.png" width="96" height="96" alt="Nice Speed Dials logo" />
</p>

<h1 align="center">Nice Speed Dials</h1>

<p align="center">
  A simple, customizable speed dial for your new tab, with folders, and support for browser bookmark sync.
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

Nice Speed Dials lets you organize your favorite websites and links on the new
tab page in Chrome, Firefox and Edge. Keep everything on one page or group your
dials into folders and subfolders. You can give each folder its own icon and
choose how many columns it shows.

## Adding speed dials and folders

Click **+** on the new tab page or press **A** when the page has focus. Choose
**Speed dial** to enter a name and web address, or **Folder** to create a
folder. To add something inside a folder, open it first.

You can also save links while browsing. Right-click the page you're on and
choose **Add to Speed Dials**. To save a link without opening it, right-click
the link and choose **Save link to Speed Dials**.

Both commands save to Home, even if **Remember last opened folder** opens your
new tabs in a subfolder.

Whether you use **+** or the right-click menu, you'll get a warning if the
address is already in Home or any of its subfolders. Choose **Add anyway** if
you want a second copy.

If a save fails, the editor keeps your changes so you can try again. If you used
the right-click menu, the editor opens with the title and address already filled
in.

## Finding a speed dial

Click the search icon or press **/** while the page has focus. Type part of a
dial's name, its web address or a folder name. Quick search looks through Home
and all its subfolders. Each result shows the folder path.

If a site's icon is missing, the dial shows an initial from its title or domain
name.

The folder path stays at the top as you scroll. Use your browser's Back and
Forward buttons to return to the same spot in a folder.

## Moving and copying dials

Drag a dial or folder to rearrange it. Drop it in the middle of a folder to move
it inside. To put it beside the folder, aim for a corner and drop it when you
see the line.

To move a dial back out, drag it to the parent folder in the path at the top of
the page. You can move whole folders this way too. Press **Esc** to cancel a
drag. If you've turned on reduced motion on your device, dials skip the
animation when you drop them.

The three-dot menu lets you edit, duplicate or delete a dial or folder.
Duplicating a folder copies its contents, icons and column settings. If you want
to open every link in the folder, including the ones in subfolders, choose
**Open all in new tabs**.

You'll see a notification if a move, copy or restore fails, or if the bookmarks
were saved but some folder settings weren't.

## Undoing a deletion

Click **Undo** in the same tab within 15 seconds. It works for the last dial or
folder you deleted, including everything in the folder. The browser gives the
restored bookmarks new IDs.

Closing or reloading the tab or switching Home folders clears Undo. It can't
recover anything deleted in your browser's bookmark manager. If you delete the
default folder there, Nice Speed Dials can only recreate an empty folder.

## Keyboard shortcuts

These shortcuts work when the new tab page has focus. Press **Tab** to leave the
address bar. You can also find them in **Settings → Shortcuts**.

| Key        | Action                                                |
| ---------- | ----------------------------------------------------- |
| **/**      | Search Home and its subfolders by name or web address |
| **A**      | Add a dial or folder                                  |
| Arrow keys | Move between dials and folders                        |
| **Enter**  | Open the selected dial or folder                      |
| **Esc**    | Cancel a drag, close search or go up one folder       |

Turn off **Show quick search** in **Settings → General** to hide the search
button and disable its shortcut.

## Customizing your new tab

If you've hidden the Settings button, right-click the new tab page and choose
**Toggle Settings**.

In **General**, you can choose your Home folder and decide whether links open in
a new tab.

Nice Speed Dials uses your browser's language by default. To switch to one of
the 20 available languages, go to **Settings → General → Language**. The change
takes effect right away in open Nice Speed Dials tabs and the right-click menu.
In Arabic, the layout runs from right to left.

In **Appearance**, Chrome-style presets change with light and dark mode. If you
want the same color in both, enter a hex color. You can also upload a background
image and dim or blur it.

To set the number of columns for a folder, open it and go to **Settings →
Layout**. With **Fit columns to window** turned on, the grid uses fewer columns
in narrow windows and keeps your chosen count as the maximum. **Show folders
first** changes the order on the page without rearranging your bookmarks.

You can also change the size and corner radius of the dials, resize their titles
or hide them. To change a folder's icon, open its three-dot menu and choose
**Edit** to search the icon library.

You'll find the [release notes](CHANGELOG.md) and links to videos on YouTube
under **About → What's new in v9**.

## Where your speed dials are saved

Nice Speed Dials saves each dial as a browser bookmark. By default, you'll find
your dials in this folder.

```text
NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]
```

Any bookmark you add to this folder also appears on your new tab. If you're
upgrading to v9, you can keep using your existing dials without changing
anything.

To use a different folder, go to **Settings → General → Home folder** and click
**Choose folder**. Switching folders doesn't move or copy your bookmarks. Use
the reset arrow to return to the default folder, even if the one you picked is
missing.

> [!IMPORTANT]
>
> Deleting a dial deletes the bookmark. Deleting a folder deletes everything in
> it, including bookmarks you had before you installed Nice Speed Dials.

## Sync and privacy

Your browser can sync speed dials across devices when bookmark sync is on.
Choose your Home folder on each device. Language, layout, folder icons and
backgrounds stay local. Uninstalling Nice Speed Dials leaves your bookmarks in
the browser.

Nice Speed Dials requires no account, includes no analytics and doesn't store
your bookmarks on a server. **Add to Speed Dials** uses temporary access to the
current tab to save its title and address.

Chrome and Edge supply site icons. On Firefox, Nice Speed Dials sends the site's
hostname and any nonstandard port to FaviconKit to fetch the icon. The request
leaves out the page path and query string.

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
- [Tailwind CSS](https://tailwindcss.com/) for styles and shared design tokens.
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

- Node.js 22.18 or newer to run the tests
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

Development builds start with a separate bookmark folder.

```text
DEV_NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]
```

If you choose another Home folder, the development build can edit the bookmarks
in that folder. Use a test profile for changes you plan to discard.

### Load a production build manually

#### Chrome or Edge

1. Run `yarn build`.
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select `.output/chrome-mv3`.

#### Firefox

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

Keep generated files in `.wxt` and `.output` out of commits. See the
[testing guide](tests/README.md) for unit tests, browser checks and the v8 to v9
upgrade test.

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
from files in the repository root. The store listing is in `DESCRIPTION.md`. The
update page reads release notes from `CHANGELOG.md`.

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
