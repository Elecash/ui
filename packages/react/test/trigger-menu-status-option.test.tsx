// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, expect, test } from "vitest"
import { keys, type } from "../../core/src/testing/input"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
} from "../src/trigger-menu"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

let root: Root | undefined
afterEach(async () => {
  await React.act(async () => root?.unmount())
  root = undefined
  document.body.replaceChildren()
})

const names = ["Hollis Grant", "Inès Moreau"]

function Mentions({
  status,
  empty,
}: {
  status: "idle" | "loading"
  empty: boolean
}) {
  return (
    <TriggerMenu triggers={[{ char: "@", filter: false }]} status={status}>
      <TriggerMenuInput aria-label="Message" />
      <TriggerMenuStatus data-testid="status">
        {(state) => `${state.status} ${state.open}`}
      </TriggerMenuStatus>
      <TriggerMenuContent>
        {empty && <TriggerMenuEmpty>No one found</TriggerMenuEmpty>}
        <TriggerMenuList>
          {(state) =>
            names
              .filter((name) =>
                name.toLowerCase().startsWith(state.query.toLowerCase())
              )
              .map((name) => (
                <TriggerMenuItem key={name} value={name}>
                  {name}
                </TriggerMenuItem>
              ))
          }
        </TriggerMenuList>
      </TriggerMenuContent>
    </TriggerMenu>
  )
}

const statusText = () =>
  document.querySelector("[data-testid=status]")!.textContent

async function loadNothing(empty: boolean) {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () =>
    root!.render(<Mentions status="loading" empty={empty} />)
  )
  document.querySelector("textarea")!.focus()
  await React.act(() => type(document, "@zed"))
  expect(statusText()).toBe("loading true")
  await React.act(async () =>
    root!.render(<Mentions status="idle" empty={empty} />)
  )
}

test("the menu closes once the status option is idle with nothing matching", async () => {
  await loadNothing(false)
  expect(statusText()).toBe("idle false")
  const prevented: boolean[] = []
  document.addEventListener(
    "keydown",
    (event) => prevented.push(event.defaultPrevented),
    { once: true }
  )
  await React.act(() => keys(document, ["Enter"]))
  expect(prevented).toEqual([false])
})

test("the empty part shows once the status option is idle with nothing matching", async () => {
  await loadNothing(true)
  expect(statusText()).toBe("idle true")
  expect(
    document.querySelector("[data-slot=trigger-menu-empty]")?.textContent
  ).toBe("No one found")
})
