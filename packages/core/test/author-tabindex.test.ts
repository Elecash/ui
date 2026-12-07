// @vitest-environment jsdom
// A tabindex the author passes replaces a part's own, like a checkbox's or a
// toast's, except on a roving group's item, whose tabindex the group manages.
import { afterEach, expect, test } from "vitest"
import { checkbox } from "../src/components/checkbox/checkbox"
import { createRovingFocus } from "../src/foundation/focus/roving-focus"
import { attrs, bind, yieldToAuthor } from "../src/foundation/kernel/part"
import {
  adoptAuthored,
  applyAttrs,
  markAuthored,
} from "../src/foundation/kernel/live"
import { definePrimitive } from "../src/foundation/kernel/primitive"
import { selectAllFeature } from "../src/foundation/lists/listbox-select-all"

afterEach(() => document.body.replaceChildren())

const group = definePrimitive({
  name: "group",
  options: { alone: "boolean" },
  state: (options: { alone?: boolean }) => ({ inGroup: !options.alone }),
  api: () => ({}),
  slots: (slot) => ({
    stop: slot({ attrs: () => ({ tabindex: "0" }) }),
    button: slot<{ disabled?: boolean }>({
      props: { disabled: "boolean" },
      attrs: (_, { props }) => ({ tabindex: props.disabled ? "-1" : "0" }),
    }),
    item: slot({
      focus: "roving",
      attrs: () => ({ tabindex: "-1" }),
    }),
    member: slot({
      focus: (state) => (state.inGroup ? "roving" : "tab-stop"),
      attrs: () => ({ tabindex: "-1" }),
    }),
  }),
})

const rows = definePrimitive({
  name: "rows",
  state: () => ({ focused: null as string | null }),
  api: (context) => ({
    roving: createRovingFocus(context, { slot: "row", key: "focused" }),
  }),
  slots: (slot) => ({
    row: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        tabindex: part.api.roving.tabIndex(state, part),
      }),
    }),
  }),
})

const authored = () => true

test("an author's tabindex replaces a part's own", () => {
  const part = group({ id: "g" }).part("stop")
  expect(yieldToAuthor(attrs(part), authored).tabindex).toBe(undefined)
  expect(attrs(part).tabindex).toBe("0")
})

test("a roving item keeps the tabindex its group gives it", () => {
  const instance = group({ id: "g" })
  expect(yieldToAuthor(attrs(instance.part("item")), authored).tabindex).toBe(
    "-1"
  )
  expect(yieldToAuthor(attrs(instance.part("member")), authored).tabindex).toBe(
    "-1"
  )
  const alone = group({ id: "a", alone: true })
  expect(yieldToAuthor(attrs(alone.part("member")), authored).tabindex).toBe(
    undefined
  )
})

test("an item of createRovingFocus keeps its tabindex without declaring it roving", () => {
  const part = rows({ id: "r" }).part("row", { value: "a" })
  expect(yieldToAuthor(attrs(part), authored).tabindex).toBe("0")
})

test("core keeps an author's tabindex on an element it writes to itself", () => {
  const instance = group({ id: "g" })
  const stop = document.body.appendChild(document.createElement("div"))
  stop.setAttribute("tabindex", "-1")
  applyAttrs(stop, attrs(instance.part("stop")))
  expect(stop.getAttribute("tabindex")).toBe("-1")
  const item = document.body.appendChild(document.createElement("div"))
  item.setAttribute("tabindex", "0")
  applyAttrs(item, attrs(instance.part("item")))
  expect(item.getAttribute("tabindex")).toBe("-1")
})

test("a checkbox rendered as a custom element leaves the tab order when the author asks", () => {
  const instance = checkbox({ id: "row" })
  const el = document.body.appendChild(document.createElement("ui-checkbox"))
  el.setAttribute("tabindex", "-1")
  bind(instance.part("root"), el)
  const own = attrs(instance.part("root"))
  expect(own.tabindex).toBe("0")
  applyAttrs(el, own)
  expect(el.getAttribute("tabindex")).toBe("-1")
  instance.destroy()
})

test("an author's tabindex stays theirs once the part's own matches it and changes again", () => {
  const instance = group({ id: "g" })
  const el = document.body.appendChild(document.createElement("div"))
  el.setAttribute("tabindex", "-1")
  for (const disabled of [false, true, false]) {
    applyAttrs(el, attrs(instance.part("button", { disabled })))
    expect(el.getAttribute("tabindex")).toBe("-1")
  }
})

test("a combobox's select-all option is the list's roving item while focus is in it", () => {
  const { focus } = selectAllFeature({ focus: "active-descendant" }).slots[
    "select-all"
  ] as unknown as { focus: (state: { focusInList: boolean }) => string }
  expect(focus({ focusInList: true })).toBe("roving")
  expect(focus({ focusInList: false })).toBe("active-descendant")
})

test("a tabindex the element had before any write stays the author's, even matching the part's", () => {
  const instance = group({ id: "g" })
  for (const mark of [
    adoptAuthored,
    (el: HTMLElement) => markAuthored(el, "tabindex"),
  ]) {
    const el = document.body.appendChild(document.createElement("div"))
    el.setAttribute("tabindex", "-1")
    mark(el)
    for (const disabled of [true, false]) {
      applyAttrs(el, attrs(instance.part("button", { disabled })))
      expect(el.getAttribute("tabindex")).toBe("-1")
    }
    el.removeAttribute("tabindex")
    applyAttrs(el, attrs(instance.part("button", { disabled: true })))
    expect(el.getAttribute("tabindex")).toBe("-1")
    applyAttrs(el, attrs(instance.part("button", { disabled: false })))
    expect(el.getAttribute("tabindex")).toBe("0")
  }
})
