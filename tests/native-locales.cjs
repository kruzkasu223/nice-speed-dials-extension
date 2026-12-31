// The Linux Chromium UI locale is chosen when the browser process starts.
// Playwright's page locale alone cannot exercise extension fallback resolution.
const { chromium } = require("playwright")
const path = require("node:path")
const fs = require("node:fs")
const assert = require("node:assert/strict")
const ext = path.resolve(".output/chrome-mv3")
const shipped = fs.readdirSync(path.join(ext, "_locales"))
const variants = [
  "en-US",
  "en-GB",
  "zh-TW",
  "fa",
  "pt-PT",
  "el",
  "nb",
  "sr",
  "fi",
  "he",
  "lt",
  "ro",
  "sk",
  "sv",
  "th",
]
const locales = new Set([
  ...variants,
  ...shipped
    .filter((name) => name !== "en")
    .map((name) => name.replace("_", "-")),
])
async function checkLocale(lang) {
  const ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    executablePath: process.env.CHROMIUM_PATH,
    env: { ...process.env, LANGUAGE: lang.replace("-", "_") },
    args: [
      "--lang=" + lang,
      "--disable-extensions-except=" + ext,
      "--load-extension=" + ext,
    ],
  })
  try {
    const worker =
      ctx.serviceWorkers()[0] ??
      (await ctx.waitForEvent("serviceworker", { timeout: 8000 }))
    const dictionary = [lang.replace("-", "_"), lang.split("-")[0], "en"].find(
      (key) => shipped.includes(key)
    )
    const expected = JSON.parse(
      fs.readFileSync(
        path.join(ext, "_locales", dictionary, "messages.json"),
        "utf8"
      )
    )
    const actual = await worker.evaluate(
      (keys) => ({
        locale: chrome.i18n.getUILanguage(),
        messages: Object.fromEntries(
          keys.map((key) => [key, chrome.i18n.getMessage(key, "A & B")])
        ),
      }),
      Object.keys(expected)
    )
    assert.equal(actual.locale, lang, "Browser did not activate " + lang)
    for (const [key, entry] of Object.entries(expected)) {
      assert.equal(
        actual.messages[key],
        entry.message.replaceAll("$value$", "A & B"),
        lang + " " + key
      )
    }
    if (["fa", "he", "ar", "zh-CN", "zh-TW"].includes(lang)) {
      const page = await ctx.newPage()
      await page.goto(new URL("newtab.html", worker.url()).href)
      await page
        .getByRole("button", {
          name: expected.openSettings.message,
          exact: true,
        })
        .click()
      await page
        .getByRole("tab", { name: expected.general.message, selected: true })
        .waitFor()
      assert.deepEqual(
        await page.evaluate(() => [
          document.documentElement.lang,
          document.dir,
        ]),
        [dictionary.replace("_", "-"), dictionary === "ar" ? "rtl" : "ltr"]
      )
    }
    console.log(lang, "matched", dictionary, Object.keys(expected).length)
  } finally {
    await ctx.close()
  }
}
;(async () => {
  for (const locale of locales) await checkLocale(locale)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
