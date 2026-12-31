# Chrome Web Store permission justifications

Privacy practices dashboard copy for Nice Speed Dials.

## bookmarks

Nice Speed Dials reads and updates a folder in the user's browser bookmarks to
display and organize speed dials. The browser can sync these bookmarks across
devices and keeps them after the extension is removed.

## contextMenus

The right-click menu provides **Toggle Settings** on the new tab page. On
webpages it provides **Add to Speed Dials** and a command for saving a
link directly.

## storage

Nice Speed Dials saves preferences in local extension storage, including grid
layout, dial size, light or dark mode, background and text color choices, and
uploaded background images and the selected folder ID. These preferences stay
on the device. Browser session storage passes duplicate or failed saves to
the editor for review.

## activeTab

When the user chooses **Add to Speed Dials**, Nice Speed Dials uses temporary
access to the current tab to save the page's title and address as a bookmark.

## favicon

Nice Speed Dials uses the browser's favicon API in Chrome and Edge to show saved
sites' icons on the new tab page.
