// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, test } from "vitest"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/select"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
Element.prototype.scrollIntoView ??= () => {}
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined

afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const settle = () =>
  React.act(() => new Promise((resolve) => setTimeout(resolve, 20)))

function render(
  open: boolean,
  content: { initialFocus?: string; finalFocus?: string }
) {
  return React.act(async () =>
    root!.render(
      <>
        <Select open={open} defaultValue="banana">
          <SelectTrigger aria-label="Fruit">
            <SelectValue />
          </SelectTrigger>
          <SelectContent {...content}>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="banana">Banana</SelectItem>
          </SelectContent>
        </Select>
        <button id="other">Other</button>
      </>
    )
  )
}

async function mount(content: { initialFocus?: string; finalFocus?: string }) {
  const host = document.createElement("div")
  // jsdom can't show a popover, keeps it display: none and won't focus in it.
  const style = document.createElement("style")
  style.textContent = "[popover] { display: block !important }"
  document.body.append(style, host)
  root = createRoot(host)
  await render(false, content)
  const trigger = host.querySelector<HTMLElement>("button[aria-haspopup]")!
  trigger.focus()
  await render(true, content)
  await settle()
  return {
    trigger,
    other: document.getElementById("other"),
    close: async () => {
      await render(false, content)
      await settle()
    },
  }
}

const focused = () => document.activeElement?.textContent

describe("where focus goes when a select opens", () => {
  test("to the selected item by default", async () => {
    await mount({})
    expect(focused()).toBe("Banana")
  })

  test("to what initialFocus picks", async () => {
    await mount({ initialFocus: "content" })
    expect(document.activeElement?.getAttribute("role")).toBe("listbox")
  })
})

describe("where focus goes when a select closes", () => {
  test("back to the trigger by default", async () => {
    const { trigger, close } = await mount({})
    await close()
    expect(document.activeElement).toBe(trigger)
  })

  test("to the element finalFocus names", async () => {
    const { other, close } = await mount({ finalFocus: "#other" })
    await close()
    expect(document.activeElement).toBe(other)
  })
})
