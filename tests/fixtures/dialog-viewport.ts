// The contract of the dialog-viewport fixtures. Page: Before, the trigger,
// After. Dialog: a backdrop, a viewport that scrolls, and in it the content: the
// title, text taller than the page, a nested dialog with no viewport, a close button.
const dialogViewportFixture = {
  trigger: "Read terms",
  title: "Terms of service",
  long: "Terms",
  close: "Close",
  nested: { trigger: "Details", title: "Details", close: "Done" },
}

// Options for the viewport: ?keep-mounted keeps it, and the content in it, in the page while closed.
function dialogViewportContentOptions() {
  const params = new URLSearchParams(location.search)
  return { ...(params.has("keep-mounted") && { keepMounted: true }) }
}

// ?wrapped puts an element between the viewport and the content, as an app centers a dialog.
const dialogViewportWrapped = () =>
  new URLSearchParams(location.search).has("wrapped")

export {
  dialogViewportContentOptions,
  dialogViewportFixture,
  dialogViewportWrapped,
}
export { dialogOptions as dialogViewportOptions } from "./dialog"
