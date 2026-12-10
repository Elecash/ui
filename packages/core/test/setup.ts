// A page loads the code that shows a popup ahead of its first open. Tests
// with a DOM start with it loaded, so a popup shows as its content binds.
if (typeof document !== "undefined") {
  const [{ pageFreeze, shownCode }, { placing }] = await Promise.all([
    import("../src/foundation/popups/popup"),
    import("../src/foundation/popups/popup-features"),
  ])
  await Promise.all([shownCode.load(), pageFreeze.load(), placing.load()])
}

export {}
