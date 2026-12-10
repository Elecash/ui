// @vitest-environment jsdom
import { button } from "@ui-sdk/core/button"
import { calendar } from "@ui-sdk/core/calendar"
import { createDialogController, dialog } from "@ui-sdk/core/dialog"
import { tabs } from "@ui-sdk/core/tabs"
import { render } from "@solidjs/web"
import { createSignal, flush } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { Button } from "../src/button"
import {
  Calendar,
  CalendarGrid,
  CalendarWeekdays,
  CalendarWeeks,
} from "../src/calendar"
import { Dialog, DialogContent, DialogTrigger } from "../src/dialog"
import { PartAttributesProvider } from "../src/primitive"
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs"
import type { JSX } from "@solidjs/web"

const theme: Record<string, string> = {
  root: "tabs",
  list: "tabs-list",
  tab: "tabs-tab",
  panel: "tabs-panel",
}

let host: HTMLElement | undefined
let dispose: (() => void) | undefined

function mount(view: () => JSX.Element) {
  host = document.createElement("div")
  document.body.append(host)
  dispose = render(view, host)
  flush()
  return host
}

afterEach(() => {
  dispose?.()
  host?.remove()
})

const classOf = (slot: string) =>
  host!.querySelector(`[data-slot="${slot}"]`)!.getAttribute("class")

const view = (inside?: () => JSX.Element) => (
  <Tabs defaultValue="one">
    <TabsList>
      <TabsTab value="one" class="mine">
        One
      </TabsTab>
    </TabsList>
    <TabsPanel value="one">{inside ? inside() : "Panel"}</TabsPanel>
  </Tabs>
)

test("every part of the primitive gets the props of its slot, the root too", () => {
  mount(() => (
    <PartAttributesProvider
      primitive={tabs}
      attributes={(slot, props) => ({ ...props, class: theme[slot] })}
    >
      {view()}
    </PartAttributesProvider>
  ))
  expect(classOf("tabs")).toBe("tabs")
  expect(classOf("tabs-list")).toBe("tabs-list")
  expect(classOf("tabs-panel")).toBe("tabs-panel")
})

test("the function gets the props a part was given, to merge them", () => {
  mount(() => (
    <PartAttributesProvider
      primitive={tabs}
      attributes={(slot, props) => ({
        ...props,
        class: `${theme[slot]} ${props.class}`,
      })}
    >
      {view()}
    </PartAttributesProvider>
  ))
  expect(classOf("tabs-tab")).toBe("tabs-tab mine")
})

test("a part keeps its children, and the parts of another primitive are left alone", () => {
  mount(() => (
    <PartAttributesProvider
      primitive={tabs}
      attributes={() => ({ class: "themed" })}
    >
      {view(() => (
        <Button>Save</Button>
      ))}
    </PartAttributesProvider>
  ))
  expect(classOf("tabs-panel")).toBe("themed")
  expect(classOf("button")).toBeNull()
})

test("the nearest provider wins", () => {
  mount(() => (
    <PartAttributesProvider
      primitive={tabs}
      attributes={() => ({ class: "outer" })}
    >
      <PartAttributesProvider
        primitive={button}
        attributes={() => ({ class: "outer-button" })}
      >
        <PartAttributesProvider
          primitive={tabs}
          attributes={() => ({ class: "inner" })}
        >
          {view()}
        </PartAttributesProvider>
        <Button>Save</Button>
      </PartAttributesProvider>
    </PartAttributesProvider>
  ))
  expect(classOf("tabs-list")).toBe("inner")
  expect(classOf("button")).toBe("outer-button")
})

test("a part updates when what the function reads changes", () => {
  const [size, setSize] = createSignal("sm")
  mount(() => (
    <PartAttributesProvider
      primitive={tabs}
      attributes={(_slot, props) => ({ ...props, "data-size": size() })}
    >
      {view()}
    </PartAttributesProvider>
  ))
  const list = host!.querySelector('[data-slot="tabs-list"]')!
  expect(list.getAttribute("data-size")).toBe("sm")
  setSize("lg")
  flush()
  expect(host!.querySelector('[data-slot="tabs-list"]')).toBe(list)
  expect(list.getAttribute("data-size")).toBe("lg")
})

test("a class given as a function of state reaches the function resolved", () => {
  mount(() => (
    <PartAttributesProvider
      primitive={tabs}
      attributes={(slot, props) => ({
        ...props,
        class: [theme[slot], props.class],
      })}
    >
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTab
            value="one"
            class={(state) => (state.selected ? "on" : "off")}
          >
            One
          </TabsTab>
          <TabsTab
            value="two"
            class={(state) => (state.selected ? "on" : "off")}
          >
            Two
          </TabsTab>
        </TabsList>
      </Tabs>
    </PartAttributesProvider>
  ))
  const [one, two] = [...host!.querySelectorAll('[data-slot="tabs-tab"]')]
  expect(one!.getAttribute("class")).toBe("tabs-tab on")
  expect(two!.getAttribute("class")).toBe("tabs-tab off")
})

test("the rows a calendar writes itself get theirs too", () => {
  mount(() => (
    <PartAttributesProvider
      primitive={calendar}
      attributes={(slot, props) => ({ ...props, "data-themed": slot })}
    >
      <Calendar defaultMonth="2026-10">
        <CalendarGrid>
          <CalendarWeekdays />
          <CalendarWeeks />
        </CalendarGrid>
      </Calendar>
    </PartAttributesProvider>
  ))
  expect(host!.querySelector("thead tr")!.getAttribute("data-themed")).toBe(
    "weekdays"
  )
  expect(host!.querySelector("tbody tr")!.getAttribute("data-themed")).toBe(
    "week"
  )
})

test("the function never gets a class that is still a function", () => {
  const seen: unknown[] = []
  mount(() => (
    <PartAttributesProvider
      primitive={tabs}
      attributes={(slot, props) => {
        if (slot === "tab") {
          seen.push(props.class)
        }
        return { ...props, class: [theme[slot], props.class] }
      }}
    >
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTab
            value="one"
            class={(state) => (state.selected ? undefined : "off")}
          >
            One
          </TabsTab>
        </TabsList>
      </Tabs>
    </PartAttributesProvider>
  ))
  expect(classOf("tabs-tab")).toBe("tabs-tab")
  expect(seen.some((value) => typeof value === "function")).toBe(false)
})

test("a provider inside the root reaches the rows a calendar writes itself", () => {
  mount(() => (
    <Calendar defaultMonth="2026-10">
      <CalendarGrid>
        <PartAttributesProvider
          primitive={calendar}
          attributes={(slot, props) => ({ ...props, "data-themed": slot })}
        >
          <CalendarWeekdays />
          <CalendarWeeks />
        </PartAttributesProvider>
      </CalendarGrid>
    </Calendar>
  ))
  expect(host!.querySelector("thead tr")!.getAttribute("data-themed")).toBe(
    "weekdays"
  )
  expect(host!.querySelector("tbody tr")!.getAttribute("data-themed")).toBe(
    "week"
  )
})

test("a trigger outside the provider takes what the provider around its root gives", async () => {
  const controller = createDialogController()
  mount(() => (
    <>
      <DialogTrigger controller={controller} class="mine">
        Open
      </DialogTrigger>
      <PartAttributesProvider
        primitive={dialog}
        attributes={(slot, props) => ({
          ...props,
          class: [`themed-${slot}`, props.class],
        })}
      >
        <Dialog controller={controller}>
          <DialogContent>Content</DialogContent>
        </Dialog>
      </PartAttributesProvider>
    </>
  ))
  // The trigger connects once its dialog has mounted.
  await new Promise((resolve) => setTimeout(resolve))
  flush()
  expect(host!.querySelector("button")!.getAttribute("class")).toBe(
    "themed-trigger mine"
  )
})

test("a function that returns only a class keeps a part's ref and render", () => {
  let list: HTMLElement | undefined
  mount(() => (
    <PartAttributesProvider
      primitive={tabs}
      attributes={(slot) => ({ class: theme[slot] })}
    >
      <Tabs defaultValue="one">
        <TabsList
          ref={(el: HTMLElement) => (list = el)}
          render={(props) => <section {...props} />}
        >
          <TabsTab value="one">One</TabsTab>
        </TabsList>
      </Tabs>
    </PartAttributesProvider>
  ))
  const el = host!.querySelector('[data-slot="tabs-list"]')!
  expect(el.localName).toBe("section")
  expect(el.getAttribute("class")).toBe("tabs-list")
  expect(list).toBe(el)
})
