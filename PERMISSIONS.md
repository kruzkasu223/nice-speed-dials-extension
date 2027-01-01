# Chrome Web Store permission justifications

Privacy practices dashboard copy for Nice Speed Dials.

## bookmarks

Each speed dial is a browser bookmark. Nice Speed Dials needs read access to
list folders when the user chooses Home and to show, search and check for
duplicate bookmarks within that folder and its subfolders. It needs write access
so users can add, edit, move, copy, delete and restore bookmarks and folders
from the new tab page.

The browser can sync these bookmarks across devices and keeps them after the
extension is removed.

## contextMenus

The new tab's right-click menu includes **Toggle Settings**. On other pages,
**Add to Speed Dials** saves the current page and **Save link to Speed Dials**
saves a link's destination without opening it. Both use the Home folder.

## storage

Nice Speed Dials stores the Home folder ID, language, folder icons, grid
layouts, dial size, theme, colors and background image on the device. If the
user turns on **Remember last opened folder**, it also stores that folder's ID.

When a right-click save needs confirmation or fails, browser session storage
passes the title, address and duplicate status to the editor. The editor removes
the draft from session storage after loading it.

## activeTab

When the user chooses **Add to Speed Dials**, Nice Speed Dials uses temporary
access to the current tab to save the page's title and address as a bookmark.

## favicon

Nice Speed Dials uses the browser's favicon API in Chrome and Edge to show saved
sites' icons on the new tab page.
