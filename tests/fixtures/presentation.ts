// ?presentation=sheet or ?presentation=auto presents a popup that supports it
// as a sheet, always or on small touch screens. The *-sheet projects set it.
// Its own module, since specs import some fixture modules in Node.
const presentations = ["auto", "sheet"] as const

function presentationOption() {
  const value = new URLSearchParams(location.search).get("presentation")
  const presentation = presentations.find((option) => option === value)
  return presentation ? { presentation } : {}
}

export { presentationOption }
