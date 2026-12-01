// Applies the saved light/dark choice before the app renders, so the page never flashes.
// Same storage key as next-themes ("theme"); kept external so the CSP can forbid inline scripts.
;(function () {
  try {
    var saved = localStorage.getItem("theme")
    var dark = saved === "dark" || (saved === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    document.documentElement.classList.add(dark ? "dark" : "light")
    document.documentElement.style.colorScheme = dark ? "dark" : "light"
  } catch (error) {
    // Storage blocked: stay on the light default.
  }
})()
