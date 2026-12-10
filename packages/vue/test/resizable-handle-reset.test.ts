// @vitest-environment jsdom
import { beforeAll, expect, test } from "vitest"
import { createApp, h, nextTick, ref } from "vue"
import { Resizable, ResizableHandle, ResizablePanel } from "../src/resizable"

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms))

beforeAll(() => {
  ;(
    Element.prototype as { getAnimations?: () => Animation[] }
  ).getAnimations ??= () => []
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

test("a double-click puts a controlled layout back where it started, not an even split", async () => {
  const root = document.createElement("div")
  document.body.append(root)
  const layout = ref([30, 70])
  const app = createApp(() =>
    h(
      Resizable,
      {
        layout: layout.value,
        "onUpdate:layout": (next: number[]) => (layout.value = next),
      },
      () => [
        h(ResizablePanel, { minSize: 20 }),
        h(ResizableHandle, { "aria-label": "Resize" }),
        h(ResizablePanel, { minSize: 20 }),
      ]
    )
  )
  app.mount(root)
  await nextTick()
  await wait()
  const handle = root.querySelector<HTMLElement>(
    '[data-slot="resizable-handle"]'
  )!
  handle.dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
  )
  handle.dispatchEvent(
    new KeyboardEvent("keyup", { key: "ArrowRight", bubbles: true })
  )
  await wait()
  expect(layout.value[0]).not.toBe(30)
  handle.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
  await wait()
  expect(layout.value).toEqual([30, 70])
  app.unmount()
  root.remove()
})
