# Chrome Web Store permission justifications

Privacy practices dashboard copy for Nice Speed Dials v7.

## bookmarks

All the speed dials are stored on users bookmark so it can be accessible across multiple devices and can be stored and accessible in bookmarks even if user deletes the extension.

## contextMenus

This extension adds a "Toggle Settings" option to the right-click context menu, allowing users to quickly access and toggle the settings drawer for convenient customization.

## storage

The extension uses storage to save user preferences locally, such as grid layout, dial size, dark mode, background customization, and UI settings. All data is stored locally and never transmitted to external servers.

## tabs

Reads the current tab/page's name and address after the user chooses Add to Speed Dials, and opens selected speed dials or extension links in tabs.

## declarativeNetRequestWithHostAccess

Nice Speed Dials uses this permission to set the HTTP Referer header on requests for videos embedded in its release notes. The header identifies the extension to YouTube so the videos can play. A browser-session rule limits the change to requests initiated by the extension for its specific release video embeds.

## favicon

This is a speed dials extension, where I need to display site name and favicon of that site, so I didn't wanted to rely on external api, hence used the chrome's favicon api.

## Host permission

Nice Speed Dials requests access to https://www.youtube-nocookie.com/* because Chrome requires host permission to set the Referer header on requests to that domain. The extension uses this access only for its release-note videos embedded through YouTube’s privacy-enhanced player.
