// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { createViewport, definePrimitive, type Viewport } from "../src/index"
import { bind } from "../src/foundation/kernel/part"

afterEach(() => {
  document.body.replaceChildren()
})

type CanvasState = { viewport: Viewport }

const pointer = (
  type: string,
  x: number,
  y: number,
  init: PointerEventInit = {}
) =>
  new PointerEvent(type, {
    pointerId: 1,
    pointerType: "mouse",
    isPrimary: true,
    button: 0,
    buttons: type === "pointerup" ? 0 : 1,
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
    ...init,
  })

const space = (type: "keydown" | "keyup") =>
  new KeyboardEvent(type, { key: " ", bubbles: true, cancelable: true })

function canvas() {
  const onItemPress = vi.fn()
  const primitive = definePrimitive({
    name: "pan-canvas",
    state: (): CanvasState => ({ viewport: { x: 0, y: 0, zoom: 1 } }),
    live: ["viewport"],
    api: (context) => ({
      viewport: createViewport<CanvasState>(context, {
        key: "viewport",
        surface: () => context.element("surface"),
      }),
    }),
    slots: (slot) => ({
      surface: slot({
        on: {
          pointerdown: (event, { el, api }) =>
            event.target === el && api.viewport.pointerdown(event),
        },
        bind: (el, { api }) => api.viewport.bindPan(el),
      }),
      item: slot({ on: { pointerdown: onItemPress } }),
    }),
  })
  const instance = primitive({ id: "canvas" })
  const surface = document.createElement("div")
  surface.tabIndex = 0
  surface.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 400, height: 300 }) as DOMRect
  const item = document.createElement("div")
  item.tabIndex = 0
  const button = document.createElement("button")
  surface.append(item, button)
  document.body.append(surface)
  bind(instance.part("surface"), surface)
  bind(instance.part("item"), item)
  return { instance, surface, item, button, onItemPress }
}

test("fit centers a box in the room a padding per side leaves", () => {
  const { instance } = canvas()
  instance.api.viewport.fit(
    { left: 0, top: 0, right: 200, bottom: 100 },
    { padding: { bottom: 100 }, maxZoom: 4 }
  )
  expect(instance.get().viewport).toEqual({ x: 0, y: 0, zoom: 2 })
})

test("fit with one padding number keeps that much clear on every side", () => {
  const { instance } = canvas()
  instance.api.viewport.fit(
    { left: 0, top: 0, right: 300, bottom: 200 },
    { padding: 50 }
  )
  expect(instance.get().viewport).toEqual({ x: 50, y: 50, zoom: 1 })
})

test("reveal keeps a box clear of a padded side", () => {
  const { instance } = canvas()
  instance.api.viewport.reveal(
    { left: 0, top: 260, right: 40, bottom: 290 },
    { padding: { bottom: 60 } }
  )
  expect(instance.get().viewport).toEqual({ x: 0, y: -50, zoom: 1 })
})

test("a press on an item pans while Space is held, and the item doesn't hear it", () => {
  const { instance, surface, item, onItemPress } = canvas()
  surface.dispatchEvent(space("keydown"))
  expect(surface.hasAttribute("data-panning")).toBe(true)
  item.dispatchEvent(pointer("pointerdown", 100, 100))
  surface.dispatchEvent(pointer("pointermove", 130, 90))
  surface.dispatchEvent(pointer("pointerup", 130, 90))
  expect(onItemPress).not.toHaveBeenCalled()
  expect(instance.get().viewport).toEqual({ x: 30, y: -10, zoom: 1 })
  document.dispatchEvent(space("keyup"))
  expect(surface.hasAttribute("data-panning")).toBe(false)
  item.dispatchEvent(pointer("pointerdown", 100, 100))
  expect(onItemPress).toHaveBeenCalledTimes(1)
})

test("the middle button pans from an item", () => {
  const { instance, surface, item, onItemPress } = canvas()
  item.dispatchEvent(pointer("pointerdown", 10, 10, { button: 1, buttons: 4 }))
  surface.dispatchEvent(pointer("pointermove", 50, 10, { buttons: 4 }))
  surface.dispatchEvent(pointer("pointerup", 50, 10, { button: 1 }))
  expect(onItemPress).not.toHaveBeenCalled()
  expect(instance.get().viewport.x).toBe(40)
})

test("Space on a button inside the canvas stays the button's", () => {
  const { surface, button } = canvas()
  const down = space("keydown")
  button.dispatchEvent(down)
  expect(down.defaultPrevented).toBe(false)
  expect(surface.hasAttribute("data-panning")).toBe(false)
})

test("Space in a field inside a shadow root stays the field's", () => {
  const { surface, item } = canvas()
  const input = document.createElement("input")
  item.attachShadow({ mode: "open" }).append(input)
  const down = new KeyboardEvent("keydown", {
    key: " ",
    bubbles: true,
    cancelable: true,
    composed: true,
  })
  input.dispatchEvent(down)
  expect(down.defaultPrevented).toBe(false)
  expect(surface.hasAttribute("data-panning")).toBe(false)
})

test("a middle button pan doesn't press what it ends on", () => {
  const { surface, item } = canvas()
  const onAuxClick = vi.fn()
  item.addEventListener("auxclick", onAuxClick)
  item.dispatchEvent(pointer("pointerdown", 10, 10, { button: 1, buttons: 4 }))
  surface.dispatchEvent(pointer("pointermove", 50, 10, { buttons: 4 }))
  surface.dispatchEvent(pointer("pointerup", 50, 10, { button: 1 }))
  item.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, button: 1 }))
  expect(onAuxClick).not.toHaveBeenCalled()
})

test("the surface has data-panning while a drag pans it", () => {
  const { surface } = canvas()
  surface.dispatchEvent(pointer("pointerdown", 100, 100))
  expect(surface.hasAttribute("data-panning")).toBe(false)
  surface.dispatchEvent(pointer("pointermove", 140, 100))
  expect(surface.hasAttribute("data-panning")).toBe(true)
  surface.dispatchEvent(pointer("pointerup", 140, 100))
  expect(surface.hasAttribute("data-panning")).toBe(false)
})

test("Space on a role button inside the canvas stays the button's", () => {
  const { surface, item } = canvas()
  item.setAttribute("role", "button")
  const down = space("keydown")
  item.dispatchEvent(down)
  expect(down.defaultPrevented).toBe(false)
  expect(surface.hasAttribute("data-panning")).toBe(false)
})

test("a padding side left undefined counts as none", () => {
  const { instance } = canvas()
  instance.api.viewport.fit(
    { left: 0, top: 0, right: 200, bottom: 100 },
    { padding: { top: undefined, bottom: 100 }, maxZoom: 4 }
  )
  expect(instance.get().viewport).toEqual({ x: 0, y: 0, zoom: 2 })
})

test("a press that pans doesn't click the surface, and one that stays put does", () => {
  const { surface } = canvas()
  const onClick = vi.fn()
  surface.addEventListener("click", onClick)
  surface.dispatchEvent(pointer("pointerdown", 100, 100))
  surface.dispatchEvent(pointer("pointermove", 140, 100))
  surface.dispatchEvent(pointer("pointerup", 140, 100))
  surface.dispatchEvent(new MouseEvent("click", { bubbles: true }))
  expect(onClick).not.toHaveBeenCalled()
  surface.dispatchEvent(pointer("pointerdown", 100, 100))
  surface.dispatchEvent(pointer("pointerup", 100, 100))
  surface.dispatchEvent(new MouseEvent("click", { bubbles: true }))
  expect(onClick).toHaveBeenCalledTimes(1)
})
