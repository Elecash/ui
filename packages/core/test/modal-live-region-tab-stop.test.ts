// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { bindTabStop } from "../src/foundation/focus/tabbable"
import { inertOutside } from "../src/foundation/popups/modal"

// Browsers reflect `inert` to the attribute. jsdom doesn't.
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

afterEach(() => document.body.replaceChildren())

const flush = () => new Promise((resolve) => setTimeout(resolve))

test("a scroller kept for its live region leaves the tab order behind a modal, and comes back", async () => {
  document.body.innerHTML = `<div id="viewport"><button>Open</button><p>Text</p><span role="status">Copied</span></div><div id="dialog"><input /></div>`
  const viewport = document.querySelector<HTMLElement>("#viewport")!
  const { stop } = bindTabStop(viewport, () => true, {
    skipWhenUnwanted: true,
  })
  expect(viewport.hasAttribute("tabindex")).toBe(false)
  const release = inertOutside([
    document.querySelector<HTMLElement>("#dialog")!,
  ])
  await flush()
  expect(viewport.inert).toBe(false)
  expect(viewport.querySelector("button")!.inert).toBe(true)
  expect(viewport.getAttribute("tabindex")).toBe("-1")
  release()
  await flush()
  expect(viewport.hasAttribute("tabindex")).toBe(false)
  stop()
})

test("content the page makes inert while a modal holds it counts once the modal closes", async () => {
  document.body.innerHTML = `<div id="viewport"><button>Open</button><span role="status">Copied</span></div><div id="dialog"><input /></div>`
  const viewport = document.querySelector<HTMLElement>("#viewport")!
  const { stop } = bindTabStop(viewport, () => true)
  const release = inertOutside([
    document.querySelector<HTMLElement>("#dialog")!,
  ])
  await flush()
  viewport.querySelector("button")!.setAttribute("inert", "")
  await flush()
  release()
  await flush()
  expect(viewport.querySelector("button")!.inert).toBe(true)
  expect(viewport.getAttribute("tabindex")).toBe("0")
  stop()
})
