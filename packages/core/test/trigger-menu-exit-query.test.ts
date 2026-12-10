// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { triggerMenu } from "../src/components/trigger-menu/trigger-menu"
import { mount } from "../src/testing/mount"
import { fakeEditor } from "./fake-editor"

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
]
const markup = `<root><content><list>${people
  .map(
    ({ value, label }) =>
      `<item value="${value}" label="${label}">${label}</item>`
  )
  .join("")}<separator></separator></list></content></root>`

const frames = () => new Promise((resolve) => setTimeout(resolve, 50))

// Gives the content an exit that lasts until the returned function runs.
function exitPending(content: Element) {
  const computed = window.getComputedStyle
  const fading: Record<PropertyKey, string> = {
    transitionDuration: "10s",
    transitionDelay: "0s",
    animationDuration: "0s",
    animationDelay: "0s",
  }
  vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
    const style = computed(el, pseudo)
    if (el !== content) {
      return style
    }
    return new Proxy(style, {
      get: (target, key) => {
        if (key in fading) {
          return fading[key]
        }
        const value = Reflect.get(target, key)
        return typeof value === "function" ? value.bind(target) : value
      },
    })
  })
  let end = () => {}
  const finished = new Promise<void>((resolve) => (end = resolve))
  Object.assign(content, {
    getAnimations: () => [{ finished, effect: null }],
  })
  return end
}

test("the list keeps the items that matched while it animates out", async () => {
  const editor = fakeEditor()
  const view = mount(triggerMenu, { editor, triggers: [{ char: "@" }] }, markup)
  editor.type("@hol")
  await frames()
  const shown = () =>
    people
      .filter(({ value }) => !view.part("item", value)!.hidden)
      .map(({ label }) => label)
  expect(shown()).toEqual(["Hollis Grant"])
  const end = exitPending(view.part("content")!)
  view.api.internal.choose("hollis")
  await frames()
  expect(view.state.open).toBe(false)
  expect(view.state.query).toBe("")
  expect(view.state.mounted).toBe(true)
  expect(shown()).toEqual(["Hollis Grant"])
  expect(view.part("separator")!.hidden).toBe(true)
  end()
  await frames()
  expect(view.state.mounted).toBe(false)
  editor.type(" @")
  await frames()
  expect(shown()).toEqual(["Hollis Grant", "Inès Moreau"])
  view.unmount()
})

test("a new trigger typed while the list animates out filters by its own query", async () => {
  const editor = fakeEditor()
  const view = mount(
    triggerMenu,
    {
      editor,
      triggers: [
        { char: "@", type: "mention" },
        { char: "/", type: "command", filter: false },
      ],
    },
    markup
  )
  editor.type("@hol")
  await frames()
  const end = exitPending(view.part("content")!)
  view.api.close()
  expect(view.state.open).toBe(false)
  expect(view.state.mounted).toBe(true)
  editor.type(" /")
  await frames()
  expect(view.state.open).toBe(true)
  expect(view.api.internal.itemCount()).toBe(2)
  end()
  view.unmount()
})
