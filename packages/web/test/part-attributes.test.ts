// @vitest-environment jsdom
import { button } from "@ui-sdk/core/button"
import { tabs } from "@ui-sdk/core/tabs"
import { afterEach, expect, test } from "vitest"
import { defineButtonElements } from "../src/button"
import { providePartAttributes } from "../src/index"
import { defineTabsElements } from "../src/tabs"

const theme: Record<string, string> = {
  root: "tabs",
  list: "tabs-list",
  tab: "tabs-tab",
  panel: "tabs-panel",
}

const wait = () => new Promise((resolve) => setTimeout(resolve, 10))

const markup = (id: string, inside = "Panel") => `
  <ui-tabs id="${id}" default-value="one">
    <ui-tabs-list>
      <ui-tabs-tab value="one"><button class="mine">One</button></ui-tabs-tab>
    </ui-tabs-list>
    <ui-tabs-panel value="one">${inside}</ui-tabs-panel>
  </ui-tabs>`

afterEach(() => document.body.replaceChildren())

const part = (id: string, slot: string) =>
  document.querySelector(
    `#${id}[data-slot="${slot}"], #${id} [data-slot="${slot}"]`
  )!

test("every part of a primitive whose root is inside the element gets the attributes of its slot, the root too", async () => {
  defineTabsElements()
  document.body.innerHTML = `<main>${markup("a")}</main>`
  providePartAttributes(document.querySelector("main")!, tabs, (slot) => ({
    class: theme[slot],
  }))
  await wait()
  expect(part("a", "tabs").className).toBe("tabs")
  expect(part("a", "tabs-list").className).toBe("tabs-list")
  expect(part("a", "tabs-panel").className).toBe("tabs-panel")
})

test("its classes join the ones the author wrote on the element", async () => {
  defineTabsElements()
  document.body.innerHTML = markup("a")
  providePartAttributes(document.body, tabs, (slot) => ({
    class: theme[slot],
  }))
  await wait()
  expect([...part("a", "tabs-tab").classList].sort()).toEqual([
    "mine",
    "tabs-tab",
  ])
})

test("the parts of another primitive are left alone, and the nearest element wins", async () => {
  defineTabsElements()
  defineButtonElements()
  document.body.innerHTML = `
    ${markup("a", "<ui-button><button>Save</button></ui-button>")}
    <section>${markup("b")}</section>`
  providePartAttributes(document.body, tabs, () => ({ class: "outer" }))
  providePartAttributes(document.querySelector("section")!, tabs, () => ({
    class: "inner",
  }))
  await wait()
  expect(part("a", "tabs-list").className).toBe("outer")
  expect(part("b", "tabs-list").className).toBe("inner")
  expect(document.querySelector("ui-button button")!.className).toBe("")
  providePartAttributes(document.body, button, () => ({ class: "themed" }))
  await wait()
  expect(document.querySelector("ui-button button")!.className).toBe("themed")
})

test("parts already on the page take the attributes, and a second call replaces them", async () => {
  defineTabsElements()
  document.body.innerHTML = markup("a")
  await wait()
  providePartAttributes(document.body, tabs, () => ({
    class: "first",
    "data-size": "sm",
  }))
  await wait()
  const list = part("a", "tabs-list")
  expect(list.className).toBe("first")
  expect(list.getAttribute("data-size")).toBe("sm")
  providePartAttributes(document.body, tabs, () => ({ class: "second" }))
  await wait()
  expect(list.className).toBe("second")
  expect(list.hasAttribute("data-size")).toBe(false)
})

test("the function it returns takes the attributes back", async () => {
  defineTabsElements()
  document.body.innerHTML = markup("a")
  const take = providePartAttributes(document.body, tabs, (slot) => ({
    class: theme[slot],
  }))
  await wait()
  expect(part("a", "tabs-list").className).toBe("tabs-list")
  take()
  await wait()
  expect(part("a", "tabs-list").className).toBe("")
  expect([...part("a", "tabs-tab").classList]).toEqual(["mine"])
})

test("an element its part lets go of keeps nothing it was given", async () => {
  defineTabsElements()
  document.body.innerHTML = markup("a")
  providePartAttributes(document.body, tabs, (slot) => ({
    class: theme[slot],
  }))
  await wait()
  const old = part("a", "tabs-tab")
  const next = document.createElement("button")
  old.replaceWith(next)
  document.body.append(old)
  await wait()
  expect(next.className).toBe("tabs-tab")
  expect(old.className).toBe("mine")
  providePartAttributes(document.body, tabs, () => ({ class: "again" }))
  await wait()
  expect(old.className).toBe("mine")
  expect(old.hasAttribute("data-slot")).toBe(false)
})

test("a given class a script wrote over comes back when the part next renders", async () => {
  defineTabsElements()
  document.body.innerHTML = `
    <ui-tabs id="a" default-value="one">
      <ui-tabs-list>
        <ui-tabs-tab value="one"><button>One</button></ui-tabs-tab>
        <ui-tabs-tab value="two"><button>Two</button></ui-tabs-tab>
      </ui-tabs-list>
    </ui-tabs>`
  providePartAttributes(document.body, tabs, (slot) => ({
    class: theme[slot],
  }))
  await wait()
  const second = document.querySelectorAll("button")[1]
  second.className = "mine"
  second.click()
  await wait()
  expect([...second.classList].sort()).toEqual(["mine", "tabs-tab"])
})

test("parts in a shadow root take what an element around their host was given", async () => {
  defineTabsElements()
  const host = document.body.appendChild(document.createElement("div"))
  const root = host.attachShadow({ mode: "open" })
  // jsdom has no adopted style sheets.
  Object.defineProperty(root, "adoptedStyleSheets", {
    value: [],
    writable: true,
  })
  root.innerHTML = markup("a")
  await wait()
  providePartAttributes(document.body, tabs, (slot) => ({
    class: theme[slot],
  }))
  await wait()
  expect(
    host.shadowRoot!.querySelector('[data-slot="tabs-list"]')!.className
  ).toBe("tabs-list")
})

test("a root moved to another element takes what that one gives", async () => {
  defineTabsElements()
  document.body.innerHTML = `<main>${markup("a")}</main><aside></aside>`
  const [main, aside] = [...document.body.children]
  providePartAttributes(main!, tabs, () => ({ class: "from-main" }))
  providePartAttributes(aside!, tabs, () => ({ class: "from-aside" }))
  await wait()
  expect(part("a", "tabs-list").className).toBe("from-main")
  aside!.append(document.querySelector("#a")!)
  await wait()
  expect(part("a", "tabs-list").className).toBe("from-aside")
})

test("an attribute the author wrote comes back after the parts rendered again", async () => {
  defineTabsElements()
  document.body.innerHTML = `
    <ui-tabs id="a" default-value="one">
      <ui-tabs-list data-size="lg">
        <ui-tabs-tab value="one"><button>One</button></ui-tabs-tab>
        <ui-tabs-tab value="two"><button>Two</button></ui-tabs-tab>
      </ui-tabs-list>
    </ui-tabs>`
  const take = providePartAttributes(document.body, tabs, (slot) =>
    slot === "list" ? { "data-size": "sm" } : {}
  )
  await wait()
  expect(part("a", "tabs-list").getAttribute("data-size")).toBe("sm")
  document.querySelectorAll("button")[1]!.click()
  await wait()
  take()
  expect(part("a", "tabs-list").getAttribute("data-size")).toBe("lg")
})

test("an element between the root and a part gives that part its own", async () => {
  defineTabsElements()
  document.body.innerHTML = `
    <ui-tabs id="a" default-value="one">
      <ui-tabs-list>
        <span id="item"><ui-tabs-tab value="one"><button>One</button></ui-tabs-tab></span>
      </ui-tabs-list>
    </ui-tabs>`
  providePartAttributes(document.body, tabs, () => ({ class: "around" }))
  providePartAttributes(document.querySelector("#item")!, tabs, () => ({
    class: "item",
  }))
  await wait()
  expect(part("a", "tabs-tab").className).toBe("item")
  expect(part("a", "tabs-list").className).toBe("around")
})
