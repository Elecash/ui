// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { combobox } from "../src/components/combobox/combobox"
import type { OptionsOf } from "../src/foundation/kernel/primitive-types"
import { mount } from "../src/testing"

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

const markup = `<input aria-label="Framework"></input><content><list></list></content>`
const items = ["Angular", "Astro", "Next.js", "Nuxt"]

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

async function typedInto(
  options: Omit<OptionsOf<typeof combobox>, "items">,
  text: string
) {
  const view = mount(combobox, { ...options, items }, markup)
  ;(view.part("input") as HTMLInputElement).focus()
  await view.type(text)
  const end = exitPending(view.part("content")!)
  const listed = () => view.api.internal.listbox.entries().map((e) => e.label)
  return { view, end, listed }
}

test("a single combobox's list keeps the typed filter while it animates out", async () => {
  const { view, end, listed } = await typedInto({}, "n")
  expect(listed()).toEqual(["Angular", "Next.js", "Nuxt"])
  await view.keys("Escape")
  expect(view.state.open).toBe(false)
  expect(view.state.query).toBe("")
  expect(view.state.mounted).toBe(true)
  expect(listed()).toEqual(["Angular", "Next.js", "Nuxt"])
  end()
  await frames()
  expect(view.state.mounted).toBe(false)
  expect(listed()).toEqual(items)
  view.unmount()
})

test("a multiple combobox's list keeps the typed filter while it animates out", async () => {
  const { view, end, listed } = await typedInto({ multiple: true }, "n")
  await view.keys("Escape")
  expect(view.state.query).toBe("")
  expect(listed()).toEqual(["Angular", "Next.js", "Nuxt"])
  end()
  await frames()
  expect(listed()).toEqual(items)
  view.unmount()
})

test("choosing an item closes the list on the typed filter, not the chosen label", async () => {
  const { view, end, listed } = await typedInto({}, "n")
  view.api.internal.choose("Nuxt")
  expect(view.state.open).toBe(false)
  expect(view.state.query).toBe("Nuxt")
  expect(listed()).toEqual(["Angular", "Next.js", "Nuxt"])
  end()
  await frames()
  expect(listed()).toEqual(items)
  view.unmount()
})

test("emptyItems stay hidden while a filtered list animates out", async () => {
  const { view, end, listed } = await typedInto({ emptyItems: ["Recent"] }, "n")
  await view.keys("Escape")
  expect(listed()).toEqual(["Angular", "Next.js", "Nuxt"])
  end()
  await frames()
  expect(listed()).toEqual(["Recent"])
  view.unmount()
})

test("typing while the list animates out filters by the new text at once", async () => {
  const { view, listed } = await typedInto({}, "n")
  await view.keys("Escape")
  await view.type("as")
  expect(view.state.open).toBe(true)
  expect(listed()).toEqual(["Astro"])
  view.unmount()
})
