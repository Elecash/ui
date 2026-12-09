// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { bindIndicator } from "../src/foundation/selection/indicator"

const wait = () => new Promise((resolve) => setTimeout(resolve))

afterEach(() => document.body.replaceChildren())

function indicator(index: number, calls: string[]) {
  const list = document.body.appendChild(document.createElement("div"))
  const item = list.appendChild(document.createElement("button"))
  item.setAttribute("data-item", "")
  list.checkVisibility = () => {
    calls.push(`read ${index}`)
    return true
  }
  return bindIndicator({
    list: () => list,
    active: () => item,
    itemSelector: "[data-item]",
    subscribe: () => () => {},
    write: () => calls.push(`write ${index}`),
    followHover: () => false,
  })
}

test("indicators that bind together read every box before any writes", async () => {
  const calls: string[] = []
  const stops = [0, 1, 2].map((index) => indicator(index, calls))
  expect(calls).toEqual([])
  await wait()
  expect(calls).toEqual([
    "read 0",
    "read 1",
    "read 2",
    "write 0",
    "write 1",
    "write 2",
  ])
  stops.forEach((stop) => stop())
})

test("an indicator unbound in the task it binds measures nothing", async () => {
  const calls: string[] = []
  indicator(0, calls)()
  await wait()
  expect(calls).toEqual([])
})
