// @vitest-environment jsdom
import { beforeAll, expect, test } from "vitest"
import { createAgent } from "../src/agent"
import { defineHoverCardElements } from "../src/hover-card"
import { defineMenuElements } from "../src/menu"
import { definePopoverElements } from "../src/popover"

const wait = (ms = 10) => new Promise((resolve) => setTimeout(resolve, ms))

beforeAll(() => {
  ;(
    Element.prototype as { getAnimations?: () => Animation[] }
  ).getAnimations ??= () => []
  Element.prototype.scrollIntoView ??= function () {}
  HTMLElement.prototype.showPopover ??= function () {}
  HTMLElement.prototype.hidePopover ??= function () {}
  definePopoverElements()
  defineHoverCardElements()
  defineMenuElements()
})

test("a closed popup that several triggers share is named by its content's aria-label", async () => {
  const agent = createAgent()
  document.body.innerHTML = `
    <ui-popover-trigger for="team"><button>Design</button></ui-popover-trigger>
    <ui-popover-trigger for="team"><button>Sales</button></ui-popover-trigger>
    <ui-popover id="team">
      <ui-popover-content keep-mounted hidden aria-label="Team info">
        <ui-popover-title></ui-popover-title>
      </ui-popover-content>
    </ui-popover>
    <ui-hover-card-trigger for="site"><a href="#docs">Docs</a></ui-hover-card-trigger>
    <ui-hover-card-trigger for="site"><a href="#blog">Blog</a></ui-hover-card-trigger>
    <ui-hover-card id="site">
      <ui-hover-card-content keep-mounted hidden aria-label="Link preview"><p>Preview</p></ui-hover-card-content>
    </ui-hover-card>`
  await wait()
  const popups = agent
    .snapshot()
    .filter(
      ({ component }) => component === "popover" || component === "hover-card"
    )
    .map(({ component, label }) => [component, label])
  expect(popups).toEqual([
    ["popover", "Team info"],
    ["hover-card", "Link preview"],
  ])
})

test("a closed menu opened only from context areas is named by its content's aria-label", async () => {
  const agent = createAgent()
  document.body.innerHTML = `
    <ui-menu>
      <ui-menu-context-trigger tabindex="0">Canvas</ui-menu-context-trigger>
      <ui-menu-content keep-mounted aria-label="Canvas actions">
        <ui-menu-item value="paste">Paste</ui-menu-item>
      </ui-menu-content>
    </ui-menu>
    <ui-menu-context-trigger for="row" tabindex="0">notes.md</ui-menu-context-trigger>
    <ui-menu id="row">
      <ui-menu-content keep-mounted aria-label="Actions for notes.md">
        <ui-menu-item value="rename">Rename</ui-menu-item>
      </ui-menu-content>
    </ui-menu>`
  await wait()
  const menus = agent
    .snapshot()
    .filter(({ component }) => component === "menu")
    .map(({ label }) => label)
  expect(menus).toEqual(["Canvas actions", "Actions for notes.md"])
  const result = await agent.act({
    steps: [{ ref: "Actions for notes.md", action: "setOpen", args: [true] }],
  })
  expect(result.ok, result.error?.message).toBe(true)
})
