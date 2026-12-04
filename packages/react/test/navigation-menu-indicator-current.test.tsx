// @vitest-environment jsdom
// A link that becomes `current` after the first render, as a client-side
// router makes it, moves the indicator, though React binds the root after it.
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterAll, afterEach, expect, test } from "vitest"
import {
  NavigationMenu,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "../src/navigation-menu"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const pages = [
  { name: "Home", left: 0, width: 39 },
  { name: "Stores", left: 47, width: 50 },
  { name: "Reports", left: 105, width: 60 },
]

const offsetLeft = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "offsetLeft"
)!
Object.defineProperty(HTMLElement.prototype, "offsetLeft", {
  configurable: true,
  get(this: HTMLElement) {
    return Number(this.dataset.left ?? 0)
  },
})

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

afterAll(() => {
  Object.defineProperty(HTMLElement.prototype, "offsetLeft", offsetLeft)
})

function Menu({ current }: { current: string }) {
  return (
    <NavigationMenu aria-label="Main">
      <NavigationMenuList>
        {pages.map((page) => (
          <NavigationMenuItem key={page.name}>
            <NavigationMenuLink
              href={`#${page.name}`}
              current={current === page.name}
              data-left={page.left}
              style={{ width: page.width }}
            >
              {page.name}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
      <NavigationMenuIndicator data-testid="indicator" />
    </NavigationMenu>
  )
}

const settle = () =>
  React.act(async () => {
    await new Promise((resolve) => setTimeout(resolve))
  })

test("the indicator moves to the link that becomes current", async () => {
  const container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
  await React.act(async () => root!.render(<Menu current="Home" />))
  await settle()
  const indicator = container.querySelector<HTMLElement>(
    '[data-slot="navigation-menu-indicator"]'
  )!
  expect(indicator.style.getPropertyValue("--active-item-left")).toBe("0px")
  expect(indicator.style.getPropertyValue("--active-item-width")).toBe("39px")

  await React.act(async () => root!.render(<Menu current="Reports" />))
  await settle()
  expect(container.querySelector('[aria-current="page"]')?.textContent).toBe(
    "Reports"
  )
  expect(indicator.style.getPropertyValue("--active-item-left")).toBe("105px")
  expect(indicator.style.getPropertyValue("--active-item-width")).toBe("60px")
})
