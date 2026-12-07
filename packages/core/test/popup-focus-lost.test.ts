// @vitest-environment jsdom
// An open popup that holds focus checks whether the focused element can still
// keep it only after a change around that element, never after one beside it.
import { afterEach, expect, test, vi } from "vitest"
import { createStore } from "../src/foundation/kernel/store"
import { createPopupLayer, modalTriple } from "../src/foundation/popups/popup"

Element.prototype.getAnimations ??= () => []
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent: "[popover] { display: block !important }",
  })
)

let unbind: (() => void) | undefined

afterEach(() => {
  unbind?.()
  unbind = undefined
  document.body.replaceChildren()
})

const settle = () => new Promise((done) => setTimeout(done))

async function openPopup() {
  const trigger = document.body.appendChild(document.createElement("button"))
  const el = document.body.appendChild(document.createElement("div"))
  const around = el.appendChild(document.createElement("div"))
  const button = around.appendChild(document.createElement("button"))
  const beside = el.appendChild(document.createElement("div"))
  const store = createStore({ open: false, mounted: false }, [])
  const popup = createPopupLayer({
    preset: "popover",
    store,
    trigger: () => trigger,
    close: () => store.set({ open: false }),
    modal: () => modalTriple(false),
  })
  unbind = popup.bind(el, { initialFocus: () => button })
  popup.opening("keyboard")
  store.set({ open: true })
  await settle()
  button.focus()
  const checkVisibility = vi.fn(() => true)
  button.checkVisibility = checkVisibility
  return { el, around, button, beside, checkVisibility }
}

test("a style written beside the focused element, or on the popup to place it, reads no style", async () => {
  const { el, beside, button, checkVisibility } = await openPopup()
  expect(document.activeElement).toBe(button)
  beside.style.height = "20px"
  beside.className = "row"
  el.style.top = "10px"
  await settle()
  expect(checkVisibility).not.toHaveBeenCalled()
})

test("a style written around the focused element checks whether it still shows", async () => {
  const { around, button, checkVisibility } = await openPopup()
  expect(document.activeElement).toBe(button)
  around.className = "collapsed"
  await settle()
  expect(checkVisibility).toHaveBeenCalled()
})
