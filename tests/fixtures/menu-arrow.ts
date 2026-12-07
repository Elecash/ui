// The contract of the menu-arrow fixtures. Page: Before, the menu's trigger,
// After. Menu: an arrow, then two items. ?side=top opens it above the trigger,
// and ?presentation=sheet opens it as a sheet.
const menuArrowFixture = {
  trigger: "Share",
  items: ["Copy link", "Send by email"],
}

function menuArrowContentOptions() {
  const side = new URLSearchParams(location.search).get("side")
  return side === "top" || side === "bottom" ? ({ side } as const) : {}
}

function menuArrowOptions() {
  return new URLSearchParams(location.search).get("presentation") === "sheet"
    ? { presentation: "sheet" as const }
    : {}
}

export { menuArrowContentOptions, menuArrowFixture, menuArrowOptions }
