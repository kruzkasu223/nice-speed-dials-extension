# Chrome Web Store permission justifications

Privacy practices dashboard copy for Nice Speed Dials.

## bookmarks

All the speed dials are stored on users bookmark so it can be accessible across multiple devices and can be stored and accessible in bookmarks even if user deletes the extension.

## contextMenus

The right-click menu provides **Toggle Settings** on the new tab page and
**Add to Speed Dials** on webpages.

## storage

The extension uses storage to save user preferences locally, such as grid layout, dial size, dark mode, background customization, and UI settings. All data is stored locally and never transmitted to external servers.

## activeTab

When the user chooses **Add to Speed Dials**, Nice Speed Dials uses temporary
access to the current tab to save the page's title and address as a bookmark.

## favicon

This is a speed dials extension, where I need to display site name and favicon of that site, so I didn't wanted to rely on external api, hence used the chrome's favicon api.
