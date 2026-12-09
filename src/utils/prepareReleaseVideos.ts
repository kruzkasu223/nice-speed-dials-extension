import { browser } from "wxt/browser"

export const releaseVideos: Record<string, string> = {
  v1: "_elcX0A3V9I",
  v6: "-EoPEjAIyec",
  v7: "3p1sT7XcKA8",
}

const joinedReleaseVideosRegex = Object.values(releaseVideos).join("|")

export const prepareReleaseVideos = async () => {
  // Extension pages omit HTTP Referer even with an iframe referrer policy.
  // YouTube requires an HTTPS app identity to avoid player error 153.
  const extensionHost = window.location.hostname
  const appId = browser.runtime.id.replace(/[^a-z0-9.-]/gi, "-").toLowerCase()
  const referrer = `https://nice-speed-dials.${appId}/`

  await browser.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [1],
    addRules: [
      {
        id: 1,
        priority: 1,
        action: {
          type: "modifyHeaders",
          requestHeaders: [
            { header: "Referer", operation: "set", value: referrer },
          ],
        },
        condition: {
          initiatorDomains: [extensionHost],
          regexFilter: `^https://www\\.youtube-nocookie\\.com/embed/(${joinedReleaseVideosRegex})([?].*)?$`,
          resourceTypes: ["sub_frame"],
        },
      },
    ],
  })
}
