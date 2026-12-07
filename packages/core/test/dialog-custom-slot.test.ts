// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test } from "vitest"
import { dialog } from "../src/components/dialog/dialog"
import { drawer } from "../src/components/drawer/drawer"
import { loadSheet } from "../src/components/drawer/drawer-api"
import { mount } from "../src/testing/mount"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as never

// A drawer binds its content once the sheet's code has loaded.
beforeAll(loadSheet)

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  document.body.replaceChildren()
})

test.each([
  ["dialog", dialog],
  ["drawer", drawer],
] as const)(
  "a %s whose content has its own data-slot handles Escape before the page",
  async (_, primitive) => {
    const root = mount(
      primitive,
      { defaultOpen: true },
      `<div><trigger>Open</trigger><content><input aria-label="First" /><button>Last</button></content></div>`
    )
    unmounts.push(root.unmount)
    const content = root.part("content")!
    content.setAttribute("data-slot", "sheet-content")
    const seen: boolean[] = []
    document.body.addEventListener("keydown", (event) =>
      seen.push(event.defaultPrevented)
    )
    content.querySelector("button")!.focus()
    await root.keys("Escape")
    expect(seen).toEqual([true])
  }
)
