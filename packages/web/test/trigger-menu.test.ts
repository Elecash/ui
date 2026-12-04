// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { defineTriggerMenuElements } from "../src/trigger-menu"

Element.prototype.getAnimations ??= () => []

const wait = () => new Promise((resolve) => setTimeout(resolve, 20))

afterEach(() => document.body.replaceChildren())

test("a content with a container stays the one content, and lists the data items", async () => {
  defineTriggerMenuElements()
  document.body.innerHTML = `
    <div id="box"></div>
    <ui-trigger-menu>
      <ui-trigger-menu-input><textarea aria-label="Message"></textarea></ui-trigger-menu-input>
      <ui-trigger-menu-content container="#box" keep-mounted>
        <ui-trigger-menu-list></ui-trigger-menu-list>
      </ui-trigger-menu-content>
    </ui-trigger-menu>`
  const menu = document.querySelector("ui-trigger-menu")!
  await wait()
  menu.triggers = [{ char: "@", items: [{ value: "ada", label: "Ada" }] }]
  await wait()
  void menu.api.open({ trigger: "@" })
  await wait()
  const contents = document.querySelectorAll("ui-trigger-menu-content")
  expect(contents).toHaveLength(1)
  expect(contents[0].parentElement?.id).toBe("box")
  expect(contents[0].getAttribute("data-open")).not.toBeNull()
  expect(contents[0].style.position).toBe("fixed")
  expect(
    [...contents[0].querySelectorAll("ui-trigger-menu-item")].map(
      (item) => item.textContent
    )
  ).toEqual(["Ada"])
})

test("items rendered from data leave once the list renders rows of its own, placed by index", async () => {
  defineTriggerMenuElements()
  document.body.innerHTML = `
    <ui-trigger-menu>
      <ui-trigger-menu-input><textarea aria-label="Message"></textarea></ui-trigger-menu-input>
      <ui-trigger-menu-content keep-mounted>
        <ui-trigger-menu-list></ui-trigger-menu-list>
      </ui-trigger-menu-content>
    </ui-trigger-menu>`
  const menu = document.querySelector("ui-trigger-menu")!
  const list = document.querySelector("ui-trigger-menu-list")!
  const items = Array.from({ length: 50 }, (_, index) => ({
    value: `item-${index}`,
    label: `Item ${index}`,
  }))
  const options = () =>
    Array.from(list.querySelectorAll("ui-trigger-menu-item"))
  await wait()
  menu.triggers = [{ char: "@", items }]
  void menu.api.open({ trigger: "@" })
  await wait()
  expect(options()).toHaveLength(50)
  list.insertAdjacentHTML(
    "beforeend",
    `<div><ui-trigger-menu-item value="item-40" label="Item 40" index="40">Item 40</ui-trigger-menu-item></div>`
  )
  await wait()
  expect(options()).toHaveLength(1)
  expect(options()[0].getAttribute("aria-posinset")).toBe("41")
  expect(options()[0].getAttribute("aria-setsize")).toBe("50")
})

test("the menu fires highlight with the item's value and its index among the matches", async () => {
  defineTriggerMenuElements()
  document.body.innerHTML = `
    <ui-trigger-menu>
      <ui-trigger-menu-input><textarea aria-label="Message"></textarea></ui-trigger-menu-input>
    </ui-trigger-menu>`
  const menu = document.querySelector("ui-trigger-menu")!
  const heard: { value: unknown; index: number }[] = []
  menu.addEventListener("highlight", (event) => heard.push(event.detail))
  await wait()
  menu.triggers = [{ char: "@", items: ["Ada", "Alan", "Bob"] }]
  void menu.api.open({ trigger: "@" })
  await wait()
  document
    .querySelector("textarea")!
    .dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })
    )
  expect(heard.at(-1)).toMatchObject({ value: "Bob", index: 2 })
})
