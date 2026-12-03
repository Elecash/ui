import { flushSync, mount, unmount } from "svelte"
import { afterEach, expect, test } from "vitest"
import App from "./apps/parent-transform-app.svelte"

let cleanup: (() => void) | undefined
afterEach(() => {
  cleanup?.()
  cleanup = undefined
})

const render = () => {
  const target = document.body.appendChild(document.createElement("div"))
  const app = mount(App, { target })
  cleanup = () => {
    unmount(app)
    target.remove()
  }
  flushSync()
  return target
}

test("an input shows the value its parent sets in the change callback", () => {
  const input = render().querySelector("input")!
  input.value = "ab"
  input.dispatchEvent(new Event("input", { bubbles: true }))
  flushSync()
  expect(input.value).toBe("AB")
})

test("a token input shows the token its parent makes in the change callback", () => {
  const editor = render().querySelector<HTMLElement>(
    "[contenteditable='true']"
  )!
  editor.textContent = "ada@example.com,"
  editor.dispatchEvent(new Event("input", { bubbles: true }))
  flushSync()
  const hosts = editor.querySelectorAll("[data-slot='token-input-host']")
  expect([...hosts].map((host) => host.firstChild!.textContent)).toEqual([
    "ada@example.com",
  ])
  expect(editor.textContent).not.toContain(",")
})

test("a root made with createParts shows the value its parent sets in the change callback", () => {
  const target = render()
  target.querySelector<HTMLButtonElement>("button")!.click()
  flushSync()
  expect(target.querySelector("output")!.textContent).toBe("PEAR")
})

test("a function binding that reads a new array each time still takes a change", () => {
  const target = render()
  target.querySelector<HTMLButtonElement>("[data-slot='toggle']")!.click()
  flushSync()
  expect(target.querySelector("p")!.textContent).toBe("a")
})
