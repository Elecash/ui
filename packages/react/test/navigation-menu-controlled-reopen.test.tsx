// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "../src/navigation-menu"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover = function (this: HTMLElement) {
  this.setAttribute("data-popover-open", "")
}
HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
  this.removeAttribute("data-popover-open")
}
// jsdom has no layout. A content measures 0 inside a closed popover
// viewport, which is `display: none` in a browser.
document.head.insertAdjacentHTML(
  "beforeend",
  `<style>
    [data-slot="navigation-menu-content"] { height: 120px }
    [data-slot="navigation-menu-viewport"][popover]:not([data-popover-open]) [data-slot="navigation-menu-content"] { height: auto }
  </style>`
)

let root: Root | undefined
afterEach(async () => {
  await act(async () => root?.unmount())
  root = undefined
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

const settle = () =>
  act(
    () =>
      new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
  )

function Menu() {
  const [value, setValue] = React.useState<string | null>(null)
  return (
    <NavigationMenu aria-label="Main" value={value} onValueChange={setValue}>
      <NavigationMenuList>
        <NavigationMenuItem value="company">
          <NavigationMenuTrigger>Company</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#about">About</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuViewport />
    </NavigationMenu>
  )
}

function recordViewportHeights() {
  const heights: string[] = []
  const setProperty = CSSStyleDeclaration.prototype.setProperty
  vi.spyOn(CSSStyleDeclaration.prototype, "setProperty").mockImplementation(
    function (this: CSSStyleDeclaration, name, value, priority) {
      if (name === "--viewport-height") {
        heights.push(value)
      }
      setProperty.call(this, name, value, priority)
    }
  )
  return heights
}

async function press(trigger: HTMLElement) {
  await act(async () => trigger.click())
  await settle()
}

test("a controlled menu opened again after a close opens the viewport at its content's size", async () => {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await act(async () => root!.render(<Menu />))
  const trigger = document.querySelector<HTMLElement>(
    '[data-slot="navigation-menu-trigger"]'
  )!
  await press(trigger)
  await press(trigger)
  expect(trigger.getAttribute("aria-expanded")).toBe("false")
  const heights = recordViewportHeights()
  await press(trigger)
  expect(trigger.getAttribute("aria-expanded")).toBe("true")
  expect(heights[0]).toBe("120px")
})
