// Run before the first paint, while the new tab bundle and extension storage load.
try {
  const theme = JSON.parse(localStorage.getItem("newtab-theme"))
  if (theme) {
    const root = document.documentElement
    root.classList.toggle("dark", theme.dark)
    root.style.setProperty("--app-background-color", theme.background)
    root.style.setProperty("--app-text-color", theme.text)
    root.style.setProperty("--app-contrast-color", theme.contrast)
    root.style.setProperty("--wallpaper-blur", theme.blur)
    root.style.setProperty("--wallpaper-dim", theme.dim)
    const image = localStorage.getItem("newtab-wallpaper")
    if (image?.startsWith("data:image/")) {
      root.style.setProperty(
        "--app-background-image",
        "url(" + JSON.stringify(image) + ")"
      )
    }
  }
} catch {
  // Storage may be disabled. The app still reads the saved settings.
}
