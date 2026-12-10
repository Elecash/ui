// @vitest-environment jsdom
import { button } from "@ui-sdk/core/button"
import { calendar } from "@ui-sdk/core/calendar"
import { tabs } from "@ui-sdk/core/tabs"
import { afterEach, expect, test } from "vitest"
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type App,
  type VNodeChild,
} from "vue"
import { Button } from "../src/button"
import { Calendar, CalendarGrid } from "../src/calendar"
import { providePartAttributes } from "../src/primitive"
import { useHandle, usePart } from "../src/use-primitive"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs"

const theme: Record<string, string> = {
  root: "tabs",
  list: "tabs-list",
  tab: "tabs-tab",
  panel: "tabs-panel",
}

let app: App | undefined
let root: HTMLElement | undefined

function mount(view: () => VNodeChild, setup: () => void) {
  root = document.createElement("div")
  document.body.append(root)
  app = createApp(
    defineComponent({
      setup() {
        setup()
        return view
      },
    })
  )
  app.mount(root)
  return root
}

afterEach(() => {
  app?.unmount()
  root?.remove()
})

const classOf = (slot: string) =>
  root!.querySelector(`[data-slot="${slot}"]`)!.getAttribute("class")

const view = (inside?: () => VNodeChild) => () =>
  h(Tabs, { defaultValue: "one" }, () => [
    h(TabsList, null, () => [
      h(TabsTab, { value: "one", class: "mine" }, () => "One"),
    ]),
    h(TabsPanel, { value: "one" }, inside ?? (() => "Panel")),
  ])

test("every part of the primitive gets the attributes of its slot, the root too", async () => {
  mount(view(), () =>
    providePartAttributes(tabs, (slot, attributes) => ({
      ...attributes,
      class: theme[slot],
    }))
  )
  await nextTick()
  expect(classOf("tabs")).toBe("tabs")
  expect(classOf("tabs-list")).toBe("tabs-list")
  expect(classOf("tabs-panel")).toBe("tabs-panel")
})

test("the function gets the attributes a part was given, to merge them", async () => {
  mount(view(), () =>
    providePartAttributes(tabs, (slot, attributes) => ({
      ...attributes,
      class: [theme[slot], attributes.class],
    }))
  )
  await nextTick()
  expect(classOf("tabs-tab")).toBe("tabs-tab mine")
})

test("the parts of another primitive are left alone", async () => {
  mount(
    view(() => h(Button, null, () => "Save")),
    () => providePartAttributes(tabs, () => ({ class: "themed" }))
  )
  await nextTick()
  expect(classOf("button")).toBeNull()
})

test("the nearest call wins", async () => {
  const Inner = defineComponent({
    setup() {
      providePartAttributes(tabs, () => ({ class: "inner" }))
      return view()
    },
  })
  mount(
    () => h("div", null, [h(Inner), h(Button, null, () => "Save")]),
    () => {
      providePartAttributes(tabs, () => ({ class: "outer" }))
      providePartAttributes(button, () => ({ class: "outer-button" }))
    }
  )
  await nextTick()
  expect(classOf("tabs-list")).toBe("inner")
  expect(classOf("button")).toBe("outer-button")
})

test("a part renders again when what the function reads changes", async () => {
  const size = ref("sm")
  mount(view(), () =>
    providePartAttributes(tabs, (_slot, attributes) => ({
      ...attributes,
      "data-size": size.value,
    }))
  )
  await nextTick()
  const list = root!.querySelector('[data-slot="tabs-list"]')!
  expect(list.getAttribute("data-size")).toBe("sm")
  size.value = "lg"
  await nextTick()
  expect(list.getAttribute("data-size")).toBe("lg")
})

test("the elements the package writes inside a part get theirs too", async () => {
  mount(
    () => h(Calendar, null, () => h(CalendarGrid)),
    () =>
      providePartAttributes(calendar, (slot, attributes) => ({
        ...attributes,
        class: `c-${slot}`,
      }))
  )
  await nextTick()
  expect(classOf("calendar-week")).toBe("c-week")
  expect(classOf("calendar-weekdays")).toBe("c-weekdays")
})

test("a call between the root and a part wins over the one around the root", async () => {
  const Item = defineComponent({
    props: { value: { type: String, required: true } },
    setup(props) {
      providePartAttributes(tabs, (slot, attributes) => ({
        ...attributes,
        class: `${slot}-${props.value}`,
      }))
      return () => h(TabsTab, { value: props.value }, () => props.value)
    },
  })
  mount(
    () =>
      h(Tabs, { defaultValue: "one" }, () => [
        h(TabsList, null, () => [h(Item, { value: "one" })]),
        h(TabsPanel, { value: "one" }, () => "Panel"),
      ]),
    () => providePartAttributes(tabs, () => ({ class: "around" }))
  )
  await nextTick()
  expect(classOf("tabs-tab")).toBe("tab-one")
  expect(classOf("tabs-list")).toBe("around")
  expect(classOf("tabs-panel")).toBe("around")
})

test("a function that returns only a class keeps the ref the package gives a part", async () => {
  const seen: unknown[] = []
  const List = defineComponent({
    setup() {
      const handle = useHandle(tabs)
      const ref = (el: unknown) => seen.push(el)
      return () => h("div", handle.slot("list", {}, { ref }))
    },
  })
  mount(
    () => h(Tabs, { defaultValue: "one" }, () => [h(List)]),
    () => providePartAttributes(tabs, (slot) => ({ class: theme[slot] }))
  )
  await nextTick()
  expect(classOf("tabs-list")).toBe("tabs-list")
  expect(seen).toContain(root!.querySelector('[data-slot="tabs-list"]'))
})

test("a part rendered through usePart keeps the ref it's given too", async () => {
  const seen: unknown[] = []
  const List = defineComponent({
    setup() {
      const ref = (el: unknown) => seen.push(el)
      return usePart(tabs, "list", undefined, () => ({ ref }), "div")
    },
  })
  mount(
    () => h(Tabs, { defaultValue: "one" }, () => [h(List)]),
    () => providePartAttributes(tabs, (slot) => ({ class: theme[slot] }))
  )
  await nextTick()
  expect(classOf("tabs-list")).toBe("tabs-list")
  expect(seen).toContain(root!.querySelector('[data-slot="tabs-list"]'))
})
