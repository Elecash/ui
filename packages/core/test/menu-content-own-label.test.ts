// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { menu } from "../src/components/menu/menu"
import { mount } from "../src/testing/mount"

afterEach(() => document.body.replaceChildren())

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

test.each([
  ["its own aria-label names it", ` aria-label="Row actions"`, null],
  ["without one, its trigger names it", "", "trigger"],
])("menu content: %s", async (_, label, named) => {
  const view = mount(
    menu,
    { defaultOpen: true },
    `<div><trigger aria-label="More">⋯</trigger><content${label}><item value="copy">Copy</item></content></div>`
  )
  await settle()
  const content = view.part("content") as HTMLElement
  const labelledby = content.getAttribute("aria-labelledby")
  expect(
    labelledby && (labelledby.endsWith("-trigger") ? "trigger" : labelledby)
  ).toBe(named)
  view.unmount()
})
