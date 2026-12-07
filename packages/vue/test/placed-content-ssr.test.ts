// @vitest-environment node
import { renderToString } from "@vue/server-renderer"
import { expect, test } from "vitest"
import { createSSRApp, defineComponent, h, type Component } from "vue"
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
} from "../src/autocomplete"
import { Combobox, ComboboxContent, ComboboxInput } from "../src/combobox"
import { Command, CommandInput, CommandList } from "../src/command"
import { Menu, MenuContent, MenuTrigger } from "../src/menu"
import { Select, SelectContent, SelectTrigger } from "../src/select"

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
    render: () =>
      h(Select, { items, defaultOpen: true }, () => [
        h(SelectTrigger),
        h(styled(SelectContent)),
      ]),
  },
  {
    slot: "combobox-content",
    render: () =>
      h(Combobox, { items, defaultOpen: true }, () => [
        h(ComboboxInput, { "aria-label": "Fruit" }),
        h(styled(ComboboxContent)),
      ]),
  },
  {
    slot: "autocomplete-content",
    render: () =>
      h(Autocomplete, { items, defaultOpen: true }, () => [
        h(AutocompleteInput, { "aria-label": "Fruit" }),
        h(styled(AutocompleteContent)),
      ]),
  },
  {
    slot: "menu-content",
    render: () =>
      h(Menu, { items, defaultOpen: true }, () => [
        h(MenuTrigger, null, () => "Fruit"),
        h(styled(MenuContent)),
      ]),
  },
  {
    slot: "command-list",
    render: () =>
      h(Command, { items, "aria-label": "Fruit" }, () => [
        h(CommandInput, { "aria-label": "Search" }),
        h(styled(CommandList)),
      ]),
  },
]

test.each(cases)(
  "a $slot inside a component of the app's own is the only one in the server HTML",
  async ({ slot, render }) => {
    const html = await renderToString(createSSRApp(render))
    const parts = html.match(new RegExp(`data-slot="${slot}"`, "g")) ?? []
    expect(parts).toHaveLength(1)
    expect(html).toMatch(
      new RegExp(
        `<[^>]*class="styled"[^>]*data-slot="${slot}"|<[^>]*data-slot="${slot}"[^>]*class="styled"`
      )
    )
  }
)
