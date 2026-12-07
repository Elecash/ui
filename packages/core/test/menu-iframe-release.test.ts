// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { menu } from "../src/components/menu/menu"
import { select } from "../src/components/select/select"
import { mount } from "../src/testing/mount"

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  document.body.replaceChildren()
})

// The hold is timed by the events' timeStamp, so each press says when it happened.
function pointer(target: Element, type: string, x: number, at: number) {
  const view = target.ownerDocument.defaultView!
  const event = new view.MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    button: 0,
    clientX: x,
    clientY: 0,
  })
  Object.defineProperty(event, "pointerType", { value: "mouse" })
  Object.defineProperty(event, "timeStamp", { value: at })
  target.dispatchEvent(event)
}

test("in an iframe, a press dragged from the trigger and released on an item chooses it", () => {
  const actions: string[] = []
  const view = mount(
    menu,
    { onAction: (value: string) => void actions.push(value) },
    `<div><trigger>File</trigger><content><item value="open">Open</item></content></div>`
  )
  unmounts.push(view.unmount)
  const frame = document.createElement("iframe")
  document.body.append(frame)
  frame.contentDocument!.body.append(view.root)
  pointer(view.part("trigger")!, "pointerdown", 0, 1000)
  expect(view.state.open).toBe(true)
  const item = view.part("content")!.querySelector("[role=menuitem]")!
  pointer(item, "pointerup", 40, 1250)
  expect(actions).toEqual(["open"])
})

test("in an iframe, a press dragged from a select's trigger and released on an item chooses it", () => {
  const view = mount(
    select,
    {},
    `<root><trigger aria-label="Letter"><value /></trigger><content><item value="a">Alpha</item><item value="b">Beta</item></content></root>`
  )
  unmounts.push(view.unmount)
  const frame = document.createElement("iframe")
  document.body.append(frame)
  frame.contentDocument!.body.append(view.root)
  pointer(view.part("trigger")!, "pointerdown", 0, 1000)
  expect(view.state.open).toBe(true)
  const item = view.part("content")!.querySelectorAll("[role=option]")[1]
  pointer(item, "pointerup", 40, 1250)
  expect(view.state.value).toBe("b")
})
