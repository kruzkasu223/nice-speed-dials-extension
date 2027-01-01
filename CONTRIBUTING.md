# Contributing to Nice Speed Dials

Thank you for helping improve Nice Speed Dials. Contributions of all sizes are
welcome, including bug fixes, accessibility improvements, documentation, and new
features.

## Before you start

- Search the
  [existing issues](https://github.com/kruzkasu223/nice-speed-dials-extension/issues)
  before opening a new one.
- For a large feature or behavior change, open an issue first so the approach
  can be discussed before significant work begins.
- Keep each pull request focused on one problem. Small, focused changes are
  easier to review and test.

## Requirements

- A modern version of Node.js
- [Yarn Classic](https://classic.yarnpkg.com/) 1.x
- Chrome, Firefox, or Edge for testing the extension

## Set up the project

1. Fork the repository and clone your fork.
2. Install the dependencies:

   ```sh
   yarn install
   ```

3. If the generated WXT files are missing, prepare the project:

   ```sh
   yarn prepare
   ```

4. Start a development build:

   ```sh
   # Chrome
   yarn dev

   # Firefox
   yarn dev:firefox
   ```

WXT will create development output in generated directories such as `.wxt` and
`.output`. Do not edit or commit those directories.

Use a separate browser profile to test the Home folder picker. The development
build starts in `DEV_NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]`, but if you
select your own bookmarks bar, for example, you'll be editing the bookmarks on
that bar.

## Project structure

- `src/components` contains the application and UI components.
- `src/components/ui` contains the owned Ark UI and Tailwind components.
- `src/stores` contains bookmark, folder, modal, and settings state.
- `src/entrypoints` contains the WXT new-tab and background entry points.
- `src/index.css` contains the Tailwind entry point and shared design tokens.
- `src/utils` contains small shared utilities.
- `public` contains extension icons and other static assets.

## Development guidelines

- Write TypeScript and follow the existing SolidJS component and signal
  patterns.
- Reuse existing components, stores, theme values, and path aliases before
  introducing new abstractions.
- Keep user-facing controls keyboard accessible. Use semantic elements, visible
  labels or accessible names, and appropriate ARIA attributes.
- Nice Speed Dials uses browser bookmarks as its source of truth. Changes must
  preserve the user's bookmark data and must not recreate, move, or delete
  unrelated bookmarks.
- Use the browser APIs exposed through WXT where possible, and account for API
  differences between Chrome, Firefox, and Edge.
- Avoid committing generated output, dependency directories, or packaged ZIP
  files unless the change is specifically preparing an official release.
- Do not update version numbers or release names unless requested by a
  maintainer.

## Formatting and validation

Format the files you change:

```sh
yarn prettier --write <changed-files>
```

The tests require Node.js 22.18+ for native TypeScript support. On a fresh
checkout, build Chrome before running the tests so the context menu checks can
load the compiled service worker. Rebuild after changing the worker. See
[tests/README.md](tests/README.md) for browser checks and the v8 to v9 upgrade
test.

Run these checks before submitting a pull request.

```sh
yarn prettier --check <changed-files>
yarn typecheck
yarn test
yarn build
yarn build:firefox
```

Check the behavior your change affects in the relevant browsers.

- The new-tab page loads without console errors.
- Speed dials and folders can be created, edited, duplicated, moved, and deleted
  safely.
- Drop a dial beside a folder, refresh and check its position. Then drop it into
  the folder and refresh again.
- Delete a folder with subfolders and click **Undo**. Check the bookmarks, icons
  and column counts in each one.
- Switch Home between two folders with different bookmarks. Check which results
  you get in search and where a link saved by right-click ends up. Switch back
  and check that the original bookmarks are still there.
- Folder navigation and breadcrumbs work with nested folders.
- Settings take effect immediately and remain after a refresh.
- Background and text presets follow light and dark mode. Custom hex colors
  persist across theme changes, and each color can be reset independently.
- Changing languages updates open tabs and context menus. Check the
  right-to-left layout in Arabic.
- **Toggle Settings** opens Settings from the new tab's right-click menu. **Add
  to Speed Dials** saves the current page and **Save link to Speed Dials** saves
  the destination. Check both with the production manifest permissions.
- **Watch on YouTube** opens the selected video in a new tab. Opening release
  notes alone should leave YouTube unloaded.

## Commit messages

Use a short, descriptive subject. The repository generally follows Conventional
Commits:

```text
feat: add a new user-facing capability
fix: correct broken behavior
docs: update documentation
refactor: restructure code without changing behavior
chore: update tooling or maintenance files
```

Use the body of the commit message when the reason for a change is not obvious
from the subject.

## Pull requests

A pull request should include:

- A clear summary of what changed and why.
- A link to the related issue, when one exists.
- The browsers and scenarios you tested.
- Screenshots or a short recording for visible interface changes.
- User-facing changelog updates when the change introduces a notable feature or
  fixes a significant user-facing problem.

Please keep unrelated formatting, refactoring, dependency, and generated-file
changes out of the pull request.

By contributing, you agree that your contribution will be licensed under the
same GNU General Public License v3.0-only terms as the project.
