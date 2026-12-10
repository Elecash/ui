// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"

// A page where the code that shows a popup hasn't loaded yet, as on a first
// visit, which the setup file loads for every other test.
async function page() {
  const { createStore } = await import("../src/foundation/kernel/store")
  const { createPopupLayer, modalTriple, pageFreeze, shownCode } =
    await import("../src/foundation/popups/popup")
  return { createStore, createPopupLayer, modalTriple, pageFreeze, shownCode }
}

const unbinds: (() => void)[] = []
const settle = () => new Promise((done) => setTimeout(done))

beforeEach(() => {
  vi.resetModules()
})

afterEach(() => {
  vi.restoreAllMocks()
  unbinds.splice(0).forEach((unbind) => unbind())
  document.body.replaceChildren()
})

async function popover(open = false, modal = false) {
  const { createStore, createPopupLayer, modalTriple, ...codes } = await page()
  const trigger = document.body.appendChild(document.createElement("button"))
  const el = document.body.appendChild(document.createElement("div"))
  const field = el.appendChild(document.createElement("input"))
  const completed: boolean[] = []
  const store = createStore({ open, mounted: open }, [])
  const popup = createPopupLayer({
    preset: modal ? "dialog" : "popover",
    store,
    trigger: () => trigger,
    close: () => store.set({ open: false }),
    modal: () => modalTriple(modal),
    onOpenChangeComplete: (opened) => completed.push(opened),
  })
  // jsdom shows no popover, and nothing in one that isn't showing takes focus.
  const bind = (inline = false) =>
    unbinds.push(popup.bind(el, { inline, initialFocus: () => field }))
  return { ...codes, trigger, el, field, store, popup, completed, bind }
}

test("content that opens before the popup code loaded stays hidden until it has", async () => {
  const { el, store, popup, shownCode, bind } = await popover()
  popup.opening("pointer")
  store.set({ open: true })
  bind()
  expect(shownCode.loaded()).toBeUndefined()
  expect(el.hidden).toBe(true)
  expect(popup.element()).toBeUndefined()

  await shownCode.load()
  await settle()
  expect(el.hidden).toBe(false)
  expect(el.getAttribute("popover")).toBe("manual")
  expect(popup.element()).toBe(el)
  expect(popup.layer()).toBeDefined()
})

test("a render that shows the waiting content hides it again", async () => {
  const { el, store, popup, bind } = await popover()
  popup.opening("pointer")
  store.set({ open: true })
  bind()
  el.hidden = false
  await Promise.resolve()
  expect(el.hidden).toBe(true)
})

test("focus moves in once the content shows", async () => {
  const { field, store, popup, shownCode, bind } = await popover()
  popup.opening("keyboard")
  store.set({ open: true })
  bind(true)
  expect(document.activeElement).not.toBe(field)

  await shownCode.load()
  await settle()
  expect(document.activeElement).toBe(field)
})

test("content open from the start, in a page that painted, stays as it rendered while the code loads", async () => {
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([
    {} as PerformanceEntry,
  ])
  const { el, popup, shownCode, bind } = await popover(true)
  bind()
  expect(el.hidden).toBe(false)
  expect(el.hasAttribute("popover")).toBe(false)

  await shownCode.load()
  await settle()
  expect(el.hidden).toBe(false)
  expect(el.getAttribute("popover")).toBe("manual")
  expect(popup.element()).toBe(el)
})

test("content open from the start, before the page painted, stays hidden until the code loads", async () => {
  const { el, shownCode, bind } = await popover(true)
  bind()
  expect(el.hidden).toBe(true)

  await shownCode.load()
  await settle()
  expect(el.hidden).toBe(false)
  expect(el.getAttribute("popover")).toBe("manual")
})

test("a popup that closed while its code loaded never shows", async () => {
  const { el, store, popup, completed, shownCode, bind } = await popover()
  popup.opening("pointer")
  store.set({ open: true })
  bind()
  store.set({ open: false })
  expect(store.get().mounted).toBe(false)
  expect(completed).toEqual([false])

  await shownCode.load()
  await settle()
  expect(el.hasAttribute("popover")).toBe(false)
  expect(popup.element()).toBeUndefined()
})

test("content that left while its code loaded never shows", async () => {
  const { el, store, popup, shownCode, bind } = await popover()
  popup.opening("pointer")
  store.set({ open: true })
  bind()
  unbinds.splice(0).forEach((unbind) => unbind())

  await shownCode.load()
  await settle()
  expect(el.hasAttribute("popover")).toBe(false)
  expect(popup.element()).toBeUndefined()
})

test("a modal popup waits for the page freeze too, and freezes the page once shown", async () => {
  const { trigger, el, store, popup, pageFreeze, shownCode, bind } =
    await popover(false, true)
  popup.opening("pointer")
  store.set({ open: true })
  bind()
  await shownCode.load()
  await pageFreeze.load()
  await settle()
  expect(el.getAttribute("popover")).toBe("manual")
  await vi.waitFor(() => expect(trigger.inert).toBe(true))

  store.set({ open: false })
  expect(trigger.inert).toBe(false)
})
