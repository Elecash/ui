// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { menu } from "../src/components/menu/menu"
import { mount } from "../src/testing/mount"

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  document.body.replaceChildren()
})

function openTree(
  subOptions: (reasons: string[]) => Record<string, unknown> = () => ({
    open: true,
  })
) {
  const reasons: string[] = []
  const root = mount(
    menu,
    { defaultOpen: true },
    `<div><trigger>More</trigger><content><item value="copy">Copy</item><div data-submenu></div></content></div>`
  )
  const sub = mount(
    menu,
    {
      parent: root.api,
      onOpenChange: (open: boolean, details: { reason: string }) => {
        reasons.push(`${open} ${details.reason}`)
      },
      ...subOptions(reasons),
    },
    `<span><trigger>Open in</trigger><content><item value="a">Open in A</item></content></span>`
  )
  unmounts.push(sub.unmount, root.unmount)
  root.part("content")!.querySelector("[data-submenu]")!.append(sub.root)
  return { root, sub, reasons }
}

test("Escape on a menu whose controlled submenu stays open asks the submenu once, then closes the menu", async () => {
  const { root, sub, reasons } = openTree()
  sub.part("trigger")!.focus()
  await root.keys("Escape")
  expect(reasons).toEqual(["false escape-key"])
  expect(root.state.open).toBe(true)
  await root.keys("Escape")
  expect(root.state.open).toBe(false)
})

test("Escape inside a controlled submenu that stays open lets the next Escape close the menu", async () => {
  const { root, sub, reasons } = openTree()
  sub.part("content")!.querySelector<HTMLElement>("[role=menuitem]")!.focus()
  await root.keys("Escape")
  expect(reasons).toEqual(["false escape-key"])
  expect(root.state.open).toBe(true)
  await root.keys("Escape")
  expect(root.state.open).toBe(false)
})

test("Escape with focus back inside a controlled submenu that stays open closes the menu", async () => {
  const { root, sub, reasons } = openTree()
  const item = sub
    .part("content")!
    .querySelector<HTMLElement>("[role=menuitem]")!
  item.focus()
  await root.keys("Escape")
  item.focus()
  await root.keys("Escape")
  expect(reasons.filter((reason) => reason === "false escape-key")).toEqual([
    "false escape-key",
  ])
  expect(root.state.open).toBe(false)
})

test("Escape on a menu whose submenu refuses to be dismissed keeps asking the submenu, and both stay open", async () => {
  const { root, sub } = openTree(() => ({
    defaultOpen: true,
    dismissible: false,
  }))
  sub.part("trigger")!.focus()
  await root.keys("Escape")
  await root.keys("Escape")
  expect(sub.state.open).toBe(true)
  expect(root.state.open).toBe(true)
})

test("Escape on a menu whose submenu cancels its close keeps asking the submenu, and both stay open", async () => {
  const { root, sub, reasons } = openTree((reasons) => ({
    defaultOpen: true,
    onOpenChange: (
      open: boolean,
      details: { reason: string; cancel: () => void }
    ) => {
      reasons.push(`${open} ${details.reason}`)
      details.cancel()
    },
  }))
  sub.part("trigger")!.focus()
  await root.keys("Escape")
  await root.keys("Escape")
  expect(reasons).toEqual(["false escape-key", "false escape-key"])
  expect(sub.state.open).toBe(true)
  expect(root.state.open).toBe(true)
})

test("a controlled submenu asked by Escape is asked again once its menu closes and opens", async () => {
  const { root, sub, reasons } = openTree()
  sub.part("trigger")!.focus()
  await root.keys("Escape")
  root.api.hide()
  void root.api.show()
  await root.settle()
  sub.part("trigger")!.focus()
  reasons.length = 0
  await root.keys("Escape")
  expect(reasons).toEqual(["false escape-key"])
  expect(root.state.open).toBe(true)
})
