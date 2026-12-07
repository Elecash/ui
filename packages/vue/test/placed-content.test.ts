// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import {
  createApp,
  defineComponent,
  h,
  KeepAlive,
  nextTick,
  ref,
  type App,
  type Component,
} from "vue"
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
} from "../src/autocomplete"
import { Combobox, ComboboxContent, ComboboxInput } from "../src/combobox"
import { Command, CommandInput, CommandList } from "../src/command"
import { Menu, MenuContent, MenuTrigger } from "../src/menu"
import { Select, SelectContent, SelectTrigger } from "../src/select"

Element.prototype.getAnimations ??= () => []

let app: App | undefined
afterEach(() => {
  app?.unmount()
  app = undefined
  document.body.replaceChildren()
})

const styled = (part: Component) =>
  defineComponent({
    setup(_, { slots }) {
      return () => h(part, { class: "styled" }, slots)
    },
  })

const items = ["Apple", "Banana"]

const cases = [
  {
    slot: "select-content",
    render: (content: () => unknown) =>
      h(Select, { items, defaultOpen: true }, () => [
        h(SelectTrigger),
        content(),
      ]),
    content: styled(SelectContent),
  },
  {
    slot: "combobox-content",
    render: (content: () => unknown) =>
      h(Combobox, { items, defaultOpen: true }, () => [
        h(ComboboxInput, { "aria-label": "Fruit" }),
        content(),
      ]),
    content: styled(ComboboxContent),
  },
  {
    slot: "autocomplete-content",
    render: (content: () => unknown) =>
      h(Autocomplete, { items, defaultOpen: true }, () => [
        h(AutocompleteInput, { "aria-label": "Fruit" }),
        content(),
      ]),
    content: styled(AutocompleteContent),
  },
  {
    slot: "menu-content",
    render: (content: () => unknown) =>
      h(Menu, { items, defaultOpen: true }, () => [
        h(MenuTrigger, null, () => "Fruit"),
        content(),
      ]),
    content: styled(MenuContent),
  },
  {
    slot: "command-list",
    render: (content: () => unknown) =>
      h(Command, { items, "aria-label": "Fruit" }, () => [
        h(CommandInput, { "aria-label": "Search" }),
        content(),
      ]),
    content: styled(CommandList),
  },
]

const parts = (slot: string) =>
  [...document.querySelectorAll(`[data-slot="${slot}"]`)].map((el) =>
    el.classList.contains("styled") ? "styled" : "own"
  )

test.each(cases)(
  "a $slot inside a component of the app's own never renders beside the root's",
  async ({ slot, render, content }) => {
    const seen: string[][] = []
    const observer = new MutationObserver(() => seen.push(parts(slot)))
    observer.observe(document.body, { childList: true, subtree: true })
    app = createApp(() => render(() => h(content)))
    app.mount(document.body.appendChild(document.createElement("div")))
    expect(parts(slot)).toEqual(["styled"])
    await nextTick()
    await nextTick()
    observer.disconnect()
    expect(parts(slot)).toEqual(["styled"])
    expect(seen.flat()).not.toContain("own")
  }
)

test.each(cases)(
  "the root renders its own $slot while the app's is away",
  async ({ slot, render, content }) => {
    const show = ref(false)
    app = createApp(() => render(() => show.value && h(content)))
    app.mount(document.body.appendChild(document.createElement("div")))
    await nextTick()
    expect(parts(slot)).toEqual(["own"])
    show.value = true
    await nextTick()
    await nextTick()
    expect(parts(slot)).toEqual(["styled"])
    show.value = false
    await nextTick()
    await nextTick()
    expect(parts(slot)).toEqual(["own"])
  }
)

test.each(cases)(
  "the root renders its own $slot while KeepAlive holds the app's",
  async ({ slot, render, content }) => {
    const show = ref(true)
    const Away = defineComponent(() => () => null)
    app = createApp(() =>
      render(() => h(KeepAlive, null, () => h(show.value ? content : Away)))
    )
    app.mount(document.body.appendChild(document.createElement("div")))
    await nextTick()
    expect(parts(slot)).toEqual(["styled"])
    show.value = false
    await nextTick()
    await nextTick()
    expect(parts(slot)).toEqual(["own"])
    show.value = true
    await nextTick()
    await nextTick()
    expect(parts(slot)).toEqual(["styled"])
  }
)
