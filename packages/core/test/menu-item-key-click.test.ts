// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { menu } from "../src/components/menu/menu"
import { mount, rerenderOf } from "../src/testing/mount"

const unmounts: (() => void)[] = []
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount())
  document.body.replaceChildren()
})

async function open(markup: string, options = {}) {
  const root = mount(
    menu,
    options,
    `<div><trigger>Edit</trigger><content>${markup}</content></div>`
  )
  unmounts.push(root.unmount)
  await root.click(root.part("trigger")!)
  return root
}

const clicksOn = (text: string) => {
  const onClick = vi.fn()
  for (const el of document.querySelectorAll("[role=menuitem]")) {
    if (el.textContent === text) {
      el.addEventListener("click", onClick)
    }
  }
  return onClick
}

test.each(["Enter", "Space"])(
  "%s clicks the item, which runs its click handler and onSelect once each",
  async (key) => {
    const onAction = vi.fn()
    const root = await open(
      `<item id="copy" value="copy">Copy</item><item value="paste">Paste</item>`,
      { onAction }
    )
    const onSelect = vi.fn()
    rerenderOf(root).setProps("item", "copy", { onSelect })
    const onClick = clicksOn("Copy")
    await root.keys("ArrowDown", key)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0][0].type).toBe("click")
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(onAction.mock.calls[0][1]).toMatchObject({ source: "keyboard" })
    expect(root.state.open).toBe(false)
  }
)

test("a click handler that prevents the default skips the item's action, as for a pointer", async () => {
  const onAction = vi.fn()
  const root = await open(`<item value="copy">Copy</item>`, { onAction })
  root
    .part("item")!
    .addEventListener("click", (event) => event.preventDefault(), {
      capture: true,
    })
  await root.keys("ArrowDown", "Enter")
  expect(onAction).not.toHaveBeenCalled()
})

test("onSelect that prevents the default keeps the menu open after Enter", async () => {
  const root = await open(`<item id="copy" value="copy">Copy</item>`)
  rerenderOf(root).setProps("item", "copy", {
    onSelect: (event: Event) => event.preventDefault(),
  })
  await root.keys("ArrowDown", "Enter")
  expect(root.state.open).toBe(true)
})

test("Enter on a disabled item clicks nothing", async () => {
  const root = await open(
    `<item value="copy" disabled>Copy</item><item value="paste">Paste</item>`
  )
  const onClick = clicksOn("Copy")
  await root.keys("ArrowDown", "Enter")
  expect(onClick).not.toHaveBeenCalled()
  expect(root.state.open).toBe(true)
})

test("Space that continues a typeahead search clicks nothing", async () => {
  const onAction = vi.fn()
  const root = await open(
    `<item value="as">Save as</item><item value="all">Save all</item>`,
    { onAction }
  )
  await root.keys("s", "a", "v", "e", "Space")
  expect(onAction).not.toHaveBeenCalled()
  expect(root.state.open).toBe(true)
})
