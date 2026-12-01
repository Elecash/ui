// @vitest-environment jsdom
import { definePrimitive } from "@ui-sdk/core"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { expect, test } from "vitest"
import { createParts } from "../src/primitive"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const list = definePrimitive({
  name: "list",
  state: () => ({}),
  api: () => ({}),
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "list" }) }),
    item: slot<{ value: unknown }>({
      props: { value: "key" },
      attrs: () => ({ role: "listitem" }),
    }),
  }),
})

const { Root, Item } = createParts(list, { root: "ul", item: "li" })

test('a slot prop of kind "key" keys its part without the api giving keyOf', async () => {
  const container = document.body.appendChild(document.createElement("div"))
  const root = createRoot(container)
  await React.act(async () =>
    root.render(
      <Root>
        <Item value={{ id: 1 }}>one</Item>
        <Item value="two">two</Item>
      </Root>
    )
  )
  expect(container.querySelectorAll("[role=listitem]")).toHaveLength(2)
  await React.act(async () => root.unmount())
  container.remove()
})
