// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { animateOut } from "../src/foundation/motion/presence"
import { inertOutside } from "../src/foundation/popups/modal"

// Browsers reflect `inert` to the attribute, with a mutation record even when
// it's already there. jsdom doesn't.
Object.defineProperty(HTMLElement.prototype, "inert", {
  configurable: true,
  get(this: HTMLElement) {
    return this.hasAttribute("inert")
  },
  set(this: HTMLElement, value: boolean) {
    if (value) {
      this.setAttribute("inert", "")
    } else {
      this.removeAttribute("inert")
    }
  },
})
Element.prototype.getAnimations ??= () => []

afterEach(() => {
  document.body.replaceChildren()
})

function page() {
  const main = document.body.appendChild(document.createElement("main"))
  main
    .appendChild(document.createElement("p"))
    .setAttribute("aria-live", "polite")
  const strip = main.appendChild(document.createElement("div"))
  const dialog = document.body.appendChild(document.createElement("div"))
  return { strip, dialog }
}

test("an inert the page writes while a modal is open stays after it closes", () => {
  const { strip, dialog } = page()
  const release = inertOutside([dialog])
  expect(strip.inert).toBe(true)
  strip.inert = true
  release()
  expect(strip.inert).toBe(true)
})

test("the page's inert stays when another modal releases last", () => {
  const { strip, dialog } = page()
  const other = document.body.appendChild(document.createElement("div"))
  const first = inertOutside([dialog])
  const second = inertOutside([dialog, other])
  strip.inert = true
  first()
  second()
  expect(strip.inert).toBe(true)
})

test("without a write from the page, the modal gives its inert back", () => {
  const { strip, dialog } = page()
  inertOutside([dialog])()
  expect(strip.inert).toBe(false)
})

test("an inert the page clears while a modal is open stays cleared", () => {
  const { strip, dialog } = page()
  const release = inertOutside([dialog])
  strip.inert = false
  release()
  expect(strip.inert).toBe(false)
})

test("an exit animation on a held element isn't taken for the page's write", () => {
  const { dialog } = page()
  const popup = document.body.appendChild(document.createElement("div"))
  const release = inertOutside([dialog])
  expect(popup.inert).toBe(true)
  animateOut(popup, () => {})
  release()
  expect(popup.inert).toBe(false)
})

test("a modal doesn't release an element that was inert when it opened", () => {
  const { strip, dialog } = page()
  strip.inert = true
  const first = inertOutside([dialog])
  strip.inert = false
  const second = inertOutside([dialog])
  first()
  expect(strip.inert).toBe(true)
  second()
  expect(strip.inert).toBe(false)
})

test("an element the modal made inert is freed when it moves into the modal", async () => {
  const { strip, dialog } = page()
  const owned = strip.appendChild(document.createElement("button"))
  owned.inert = true
  const release = inertOutside([dialog])
  expect(strip.inert).toBe(true)
  dialog.append(strip)
  await Promise.resolve()
  expect(strip.inert).toBe(false)
  expect(owned.inert).toBe(true)
  release()
  expect(strip.inert).toBe(false)
  expect(owned.inert).toBe(true)
})

test("an element moved back out of the open modal is inert again", async () => {
  const { strip, dialog } = page()
  const release = inertOutside([dialog])
  const home = strip.parentElement!
  dialog.append(strip)
  await Promise.resolve()
  expect(strip.inert).toBe(false)
  home.append(strip)
  await Promise.resolve()
  expect(strip.inert).toBe(true)
  release()
  expect(strip.inert).toBe(false)
})
