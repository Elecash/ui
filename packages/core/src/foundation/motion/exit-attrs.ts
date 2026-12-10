// A part rendered while it animates out carries the ending style, so a
// framework that renders a controlled change before the instance hears it,
// like React, commits it with the state that starts the exit.
const exitAttrs = (exiting: boolean) => ({
  "data-ending-style": exiting ? "" : undefined,
})

export { exitAttrs }
