// A toast region whose toasts render a progress bar: one toast that times
// out, one that stays, an update to the first, and a button that takes the
// bar out of every toast and puts it back.
const toastProgressFixture = {
  show: "Save",
  keep: "Keep",
  update: "Update",
  bar: "Bar",
  id: "saved",
  title: "Changes saved",
  updated: "Saved again",
  kept: "Session expires soon",
  duration: 5000,
}

export { toastProgressFixture }
