import { defineBackground } from "wxt/utils/define-background"
import { storage } from "wxt/utils/storage"
import { browser, type Browser } from "wxt/browser"
import {
  findOrCreateSpeedDialsFolder,
  hasUrl,
  sourceFolderId,
} from "~/utils/speedDialBookmarks"

const UNINSTALL_SURVEY_FORM_URL = "https://tally.so/r/68Bjoe"

const getUninstallSurveyUrl = () => {
  const url = new URL(UNINSTALL_SURVEY_FORM_URL)
  url.searchParams.set("version", browser.runtime.getManifest().version)
  return url.toString()
}

const toggleSettingsDrawer = storage.defineItem<boolean>(
  "local:toggleSettingsDrawer",
  { fallback: false }
)

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(async (details) => {
    await browser.runtime.setUninstallURL(getUninstallSurveyUrl())

    if (details.reason !== "update" || import.meta.env.MODE === "development") {
      return
    }

    await browser.tabs.create({
      // @ts-expect-error - getURL is defined per-project, but not inside the package
      url: browser.runtime.getURL("/update.html"),
    })
  })

  const contextMenuHandler = async (
    info: Browser.contextMenus.OnClickData,
    tab?: Browser.tabs.Tab
  ) => {
    if (info.menuItemId === "toggleSettings") {
      const currentValue = await toggleSettingsDrawer.getValue()
      await toggleSettingsDrawer.setValue(!currentValue)
    }

    const link = info.menuItemId === "addLink"
    if (!link && info.menuItemId !== "addToSpeedDials") return
    const url = link ? info.linkUrl : (tab?.url ?? info.pageUrl)
    if (!url) return
    const title = (!link && tab?.title?.trim()) || new URL(url).hostname || url
    let duplicate = false
    try {
      const source = await sourceFolderId.getValue()
      const folder = await findOrCreateSpeedDialsFolder(source)
      const [tree] = await browser.bookmarks.getSubTree(folder.id)
      if (!tree) throw new Error("Missing source")
      duplicate = hasUrl(tree, url)
      if (!duplicate && (await sourceFolderId.getValue()) === source) {
        await browser.bookmarks.create({ parentId: folder.id, title, url })
        return
      }
    } catch (error) {
      console.error("Bookmark save failed", error)
    }
    // Review duplicates and retry failed saves in the regular editor. Keep
    // private addresses out of the extension URL and persistent storage.
    const key = "save-" + crypto.randomUUID()
    await browser.storage.session.set({ [key]: { title, url, duplicate } })
    await browser.tabs.create({
      // @ts-expect-error - getURL is defined per-project, but not inside the package
      url: browser.runtime.getURL("/newtab.html") + "#" + key,
    })
  }

  browser.contextMenus.onClicked.addListener(contextMenuHandler)

  try {
    browser.contextMenus.removeAll().then(() => {
      browser.contextMenus.create({
        title: "Toggle Settings",
        id: "toggleSettings",
        contexts: ["all"],
        documentUrlPatterns: [
          // @ts-expect-error - getURL is defined per-project, but not inside the package
          browser.runtime.getURL("/newtab.html"),
          // @ts-expect-error - getURL is defined per-project, but not inside the package
          browser.runtime.getURL("/"),
        ],
      })

      browser.contextMenus.create({
        title: "Add to Speed Dials",
        id: "addToSpeedDials",
        contexts: ["page", "selection", "image", "video", "audio", "frame"],
        documentUrlPatterns: ["<all_urls>"],
      })
      browser.contextMenus.create({
        title: "Save link to Speed Dials",
        id: "addLink",
        contexts: ["link"],
        targetUrlPatterns: ["http://*/*", "https://*/*", "ftp://*/*"],
      })
    })
  } catch {}
})
