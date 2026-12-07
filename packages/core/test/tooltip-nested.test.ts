// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { hoverCard } from "../src/components/hover-card/hover-card"
import { tooltip } from "../src/components/tooltip/tooltip"
import { mount, rerenderOf } from "../src/testing/mount"

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  document.body.replaceChildren()
})

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function pointer(el: Element, type: string, relatedTarget: Element | null) {
  const event = new PointerEvent(type, {
    pointerType: "mouse",
    relatedTarget,
    clientX: 1000,
    clientY: 1000,
  })
  el.dispatchEvent(event)
  return event
}

// jsdom doesn't track the pointer, so the test says where it is.
function hovered(el: Element) {
  const matches = el.matches.bind(el)
  el.matches = ((selector: string) =>
    selector === ":hover" || matches(selector)) as typeof el.matches
}

function withTrigger(
  name: string,
  primitive: typeof tooltip | typeof hoverCard = tooltip,
  options: Record<string, unknown> = {}
) {
  const view = mount(
    primitive,
    { delay: 0, closeDelay: 0, ...options },
    `<div><trigger>${name}</trigger><content>About ${name}</content></div>`
  )
  unmounts.push(view.unmount)
  return view
}

function nested(
  primitive: typeof tooltip | typeof hoverCard = tooltip,
  options: Record<string, unknown> = {}
) {
  const outer = withTrigger("Cell", primitive, options)
  const inner = withTrigger("Check", primitive)
  const cell = outer.part("trigger")!
  const check = inner.part("trigger")!
  cell.append(check)
  return { outer, inner, cell, check }
}

test("a tooltip on a trigger inside another's covers it, and the outer one shows again once the pointer leaves the inner trigger for the outer", async () => {
  const { outer, inner, cell, check } = nested()
  pointer(cell, "pointerenter", null)
  await wait(10)
  expect(outer.state.open).toBe(true)
  pointer(check, "pointerenter", cell)
  await wait(10)
  expect(inner.state.open).toBe(true)
  expect(outer.state.open).toBe(false)
  hovered(cell)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(true)
})

test("a hover card on a trigger inside another's covers it, and the outer one shows again once the pointer leaves the inner trigger for the outer", async () => {
  const { outer, inner, cell, check } = nested(hoverCard)
  pointer(cell, "pointerenter", null)
  await wait(10)
  expect(outer.state.open).toBe(true)
  pointer(check, "pointerenter", cell)
  await wait(10)
  expect(inner.state.open).toBe(true)
  expect(outer.state.open).toBe(false)
  hovered(cell)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(true)
})

test("the covered tooltip opens again with the pointerleave that closed the inner one", async () => {
  const events: (Event | undefined)[] = []
  const { outer, cell, check } = nested(tooltip, {
    onOpenChange: (open: boolean, details: { event?: Event }) => {
      if (open) {
        events.push(details.event)
      }
    },
  })
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  hovered(cell)
  const leave = pointer(check, "pointerleave", cell)
  await wait(10)
  expect(outer.state.open).toBe(true)
  expect(events[events.length - 1]).toBe(leave)
})

test("the covered tooltip stays closed when the pointer left both triggers", async () => {
  const { outer, inner, cell, check } = nested()
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  pointer(check, "pointerleave", null)
  pointer(cell, "pointerleave", null)
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(false)
})

test("Escape on the inner tooltip leaves the covered one closed", async () => {
  const { outer, inner, cell, check } = nested()
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  hovered(cell)
  check.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
  )
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(false)
})

test("with three nested triggers, each tooltip shows again as the pointer moves back out through them", async () => {
  const { outer, inner, cell, check } = nested()
  const icon = withTrigger("Icon")
  const glyph = icon.part("trigger")!
  check.append(glyph)
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  pointer(glyph, "pointerenter", check)
  await wait(10)
  expect(icon.state.open).toBe(true)
  hovered(cell)
  hovered(check)
  pointer(glyph, "pointerleave", check)
  await wait(10)
  expect(inner.state.open).toBe(true)
  check.matches = Element.prototype.matches.bind(check)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(true)
})

test("with three nested triggers, the outer tooltip shows again when the pointer goes from the innermost trigger straight to the outer one", async () => {
  const { outer, inner, cell, check } = nested()
  const icon = withTrigger("Icon")
  const glyph = icon.part("trigger")!
  check.append(glyph)
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  pointer(glyph, "pointerenter", check)
  await wait(10)
  hovered(cell)
  pointer(glyph, "pointerleave", cell)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(icon.state.open).toBe(false)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(true)
})

test("a covered tooltip disabled meanwhile stays closed when the pointer comes back to its trigger", async () => {
  const { outer, inner, cell, check } = nested()
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  rerenderOf(outer).setOptions({ disabled: true })
  hovered(cell)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(false)
})

test("a covered tooltip keyboard focus opened shows again while its trigger keeps focus", async () => {
  const { outer, inner, cell, check } = nested()
  cell.tabIndex = 0
  await outer.keys("Tab")
  await wait(10)
  expect(document.activeElement).toBe(cell)
  expect(outer.state.open).toBe(true)
  pointer(check, "pointerenter", cell)
  await wait(10)
  expect(inner.state.open).toBe(true)
  expect(outer.state.open).toBe(false)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(true)
})

test("a covered tooltip that's gone stays closed when the pointer leaves the inner trigger", async () => {
  const opened: boolean[] = []
  const { outer, inner, cell, check } = nested(tooltip, {
    onOpenChange: (open: boolean) => opened.push(open),
  })
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  document.body.append(cell)
  outer.unmount()
  hovered(cell)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(opened.filter(Boolean)).toHaveLength(1)
})

test("after Escape, the covered tooltip stays closed when the inner one opens and closes again", async () => {
  const { outer, inner, cell, check } = nested()
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  check.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
  )
  await wait(10)
  hovered(cell)
  pointer(check, "pointerleave", cell)
  pointer(check, "pointerenter", cell)
  await wait(10)
  expect(inner.state.open).toBe(true)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(inner.state.open).toBe(false)
  expect(outer.state.open).toBe(false)
})

test("a covered tooltip stays closed once the one covering it is gone, and opens on the next hover", async () => {
  const { outer, inner, cell, check } = nested()
  pointer(cell, "pointerenter", null)
  await wait(10)
  pointer(check, "pointerenter", cell)
  await wait(10)
  inner.unmount()
  hovered(cell)
  pointer(check, "pointerleave", cell)
  await wait(10)
  expect(outer.state.open).toBe(false)
  pointer(cell, "pointerleave", null)
  pointer(cell, "pointerenter", null)
  await wait(10)
  expect(outer.state.open).toBe(true)
})
