// @vitest-environment jsdom
import { beforeAll, expect, test } from "vitest"
import { defineHoverCardElements } from "../src/hover-card"
import { definePopoverElements } from "../src/popover"
import { defineTooltipElements } from "../src/tooltip"

const wait = () => new Promise((resolve) => setTimeout(resolve, 10))

beforeAll(() => {
  ;(
    Element.prototype as { getAnimations?: () => Animation[] }
  ).getAnimations ??= () => []
  defineTooltipElements()
  defineHoverCardElements()
})

test("a tooltip trigger around another tooltip's button describes its own element, not that button", async () => {
  document.body.innerHTML = `
    <ui-tooltip>
      <ui-tooltip-trigger>
        <span tabindex="0">Invoice 1042
          <ui-tooltip>
            <ui-tooltip-trigger><button>Archive</button></ui-tooltip-trigger>
            <ui-tooltip-content>Archive this invoice</ui-tooltip-content>
          </ui-tooltip>
        </span>
      </ui-tooltip-trigger>
      <ui-tooltip-content>Paid on March 3</ui-tooltip-content>
    </ui-tooltip>`
  await wait()
  const content = (text: string) =>
    [...document.querySelectorAll("ui-tooltip-content")].find(
      (el) => el.textContent === text
    )!.id
  expect(document.querySelector("span")!.getAttribute("aria-describedby")).toBe(
    content("Paid on March 3")
  )
  expect(
    document.querySelector("button")!.getAttribute("aria-describedby")
  ).toBe(content("Archive this invoice"))
})

test("a hover card trigger around a tooltip's button opens from its own element", async () => {
  document.body.innerHTML = `
    <ui-hover-card>
      <ui-hover-card-trigger>
        <span tabindex="0">Ada
          <ui-tooltip>
            <ui-tooltip-trigger><button>Follow</button></ui-tooltip-trigger>
            <ui-tooltip-content>Follow Ada</ui-tooltip-content>
          </ui-tooltip>
        </span>
      </ui-hover-card-trigger>
      <ui-hover-card-content>Ada Lovelace</ui-hover-card-content>
    </ui-hover-card>`
  await wait()
  expect(document.querySelector("span")!.getAttribute("data-slot")).toBe(
    "hover-card-trigger"
  )
  expect(document.querySelector("button")!.getAttribute("data-slot")).toBe(
    "tooltip-trigger"
  )
})

test("a tooltip trigger around a popover's trigger button describes its own element, with popovers defined after the markup", async () => {
  document.body.innerHTML = `
    <ui-tooltip>
      <ui-tooltip-trigger>
        <span tabindex="0">Invoice 1042
          <ui-popover>
            <ui-popover-trigger><button>Share</button></ui-popover-trigger>
            <ui-popover-content>Share this invoice</ui-popover-content>
          </ui-popover>
        </span>
      </ui-tooltip-trigger>
      <ui-tooltip-content>Paid on March 3</ui-tooltip-content>
    </ui-tooltip>`
  await wait()
  definePopoverElements()
  await wait()
  const content = document.querySelector("ui-tooltip-content")!.id
  expect(document.querySelector("span")!.getAttribute("aria-describedby")).toBe(
    content
  )
  expect(
    document.querySelector("button")!.getAttribute("aria-describedby")
  ).toBeNull()
})
