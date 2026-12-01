import type { ChangeDetails } from "@ui-sdk/core"
import { flushSync, mount, unmount } from "svelte"
import { expect, test } from "vitest"
import App from "./apps/manual-root-later-value-app.svelte"

test("a usePrimitive root accepts a change its app passes back later", () => {
  const target = document.createElement("div")
  document.body.append(target)
  const changes: ChangeDetails<"item-press">[] = []
  const app = mount(App, { target, props: { changes } }) as {
    rate: (value: number) => boolean
    set: (value: number) => void
    current: () => number
  }
  flushSync()
  expect(app.rate(3)).toBe(true)
  expect(changes[0]?.canceled).toBe(false)
  expect(app.current()).toBe(1)
  app.set(3)
  flushSync()
  expect(app.current()).toBe(3)
  unmount(app)
  target.remove()
})
