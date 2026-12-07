// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { createVirtualizer } from "../src/index"

const observers: { notify: ResizeObserverCallback; targets: Set<Element> }[] =
  []

class FakeResizeObserver {
  #entry: (typeof observers)[number]
  constructor(notify: ResizeObserverCallback) {
    this.#entry = { notify, targets: new Set() }
    observers.push(this.#entry)
  }
  observe(target: Element) {
    this.#entry.targets.add(target)
  }
  unobserve(target: Element) {
    this.#entry.targets.delete(target)
  }
  disconnect() {
    this.#entry.targets.clear()
  }
}

let cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  observers.length = 0
  vi.unstubAllGlobals()
  document.body.innerHTML = ""
})

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))

function resized(target: Element) {
  const observer = observers.find(({ targets }) => targets.has(target))!
  observer.notify(
    [{ target } as unknown as ResizeObserverEntry],
    {} as ResizeObserver
  )
}

test("a row that resizes is recorded in the next frame, not inside the observer's callback", async () => {
  vi.stubGlobal("ResizeObserver", FakeResizeObserver)
  const rows = createVirtualizer({ count: () => 100, estimate: () => 20 })
  const el = document.createElement("div")
  Object.defineProperty(el, "clientHeight", { get: () => 100 })
  document.body.append(el)
  cleanups.push(rows.connect(el))
  let height = 20
  const row = document.createElement("div")
  row.getBoundingClientRect = () => ({ height, width: 300 }) as DOMRect
  cleanups.push(rows.measure(0, row))
  const listener = vi.fn()
  cleanups.push(rows.subscribe(listener))
  height = 50
  resized(row)
  await Promise.resolve()
  expect(listener).not.toHaveBeenCalled()
  await frame()
  expect(listener).toHaveBeenCalledTimes(1)
  expect(rows.items()[1].start).toBe(50)
})
