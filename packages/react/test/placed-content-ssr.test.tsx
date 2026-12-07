// @vitest-environment node
import * as React from "react"
import { renderToString } from "react-dom/server"
import { expect, test } from "vitest"
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
} from "../src/autocomplete"
import { Combobox, ComboboxContent, ComboboxInput } from "../src/combobox"
import { Command, CommandInput, CommandList } from "../src/command"
import { Menu, MenuContent, MenuTrigger } from "../src/menu"
import { Select, SelectContent, SelectTrigger } from "../src/select"

const items = ["Apple", "Banana"]

const StyledSelect = () => <SelectContent className="styled" />
const StyledCombobox = () => <ComboboxContent className="styled" />
const StyledAutocomplete = () => <AutocompleteContent className="styled" />
const StyledMenu = () => <MenuContent className="styled" />
const StyledCommand = () => <CommandList className="styled" />

const cases = [
  {
    slot: "select-content",
    view: (
      <Select items={items} defaultOpen>
        <SelectTrigger />
        <StyledSelect />
      </Select>
    ),
  },
  {
    slot: "combobox-content",
    view: (
      <Combobox items={items} defaultOpen>
        <ComboboxInput aria-label="Fruit" />
        <StyledCombobox />
      </Combobox>
    ),
  },
  {
    slot: "autocomplete-content",
    view: (
      <Autocomplete items={items} defaultOpen>
        <AutocompleteInput aria-label="Fruit" />
        <StyledAutocomplete />
      </Autocomplete>
    ),
  },
  {
    slot: "menu-content",
    view: (
      <Menu items={items} defaultOpen>
        <MenuTrigger>Fruit</MenuTrigger>
        <StyledMenu />
      </Menu>
    ),
  },
  {
    slot: "command-list",
    view: (
      <Command items={items} aria-label="Fruit">
        <CommandInput aria-label="Search" />
        <StyledCommand />
      </Command>
    ),
  },
]

test.each(cases)(
  "a $slot inside a component of the app's own is the only one in the server HTML",
  ({ slot, view }) => {
    for (const html of [
      renderToString(view),
      renderToString(<React.StrictMode>{view}</React.StrictMode>),
    ]) {
      const parts = html.match(new RegExp(`data-slot="${slot}"`, "g")) ?? []
      expect(parts).toHaveLength(1)
      expect(html).toMatch(
        new RegExp(
          `<[^>]*class="styled"[^>]*data-slot="${slot}"|<[^>]*data-slot="${slot}"[^>]*class="styled"`
        )
      )
    }
  }
)
