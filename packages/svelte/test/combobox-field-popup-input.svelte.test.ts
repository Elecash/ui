import { flushSync, mount, unmount } from "svelte"
import { afterEach, expect, test } from "vitest"
import App from "./apps/combobox-field-popup-input-app.svelte"

HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let app: ReturnType<typeof mount> | undefined

afterEach(() => {
  if (app) {
    unmount(app)
  }
  app = undefined
  document.body.replaceChildren()
})

async function render(inPopup: boolean) {
  app = mount(App, { target: document.body, props: { inPopup } })
  flushSync()
  await new Promise((resolve) => setTimeout(resolve, 20))
  flushSync()
  return {
    input: document.querySelector('input[role="combobox"]')!,
    label: document.querySelector('[data-slot="field-label"]')!,
    description: document.querySelector('[data-slot="field-description"]')!,
  }
}

test("a search input in the popup keeps its own name in a Field", async () => {
  const { input, label, description } = await render(true)
  expect(input.getAttribute("aria-label")).toBe("Search projects")
  expect(input.hasAttribute("aria-labelledby")).toBe(false)
  expect(input.getAttribute("aria-describedby") ?? "").not.toContain(
    description.id
  )
  expect(label.getAttribute("for")).not.toBe(input.id)
})

test("an input beside the trigger is the Field's control", async () => {
  const { input, label } = await render(false)
  expect(input.getAttribute("aria-labelledby")?.split(" ")).toContain(label.id)
  expect(label.getAttribute("for")).toBe(input.id)
})
