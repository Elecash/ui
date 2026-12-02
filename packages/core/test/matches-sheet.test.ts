// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { matchesSheet } from "../src"
import { dialog } from "../src/components/dialog/dialog"
import { attrs } from "../src/foundation/kernel/part"

const screen = (matching: string[]) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: matching.includes(query),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }))

afterEach(() => vi.unstubAllGlobals())

test.each([
  ["a small touch screen", ["(max-width: 640px) and (pointer: coarse)"], true],
  ["a narrow window with a mouse", [], false],
])('on %s, it answers as "auto" presents', (_, matching, sheet) => {
  screen(matching)
  const instance = dialog({ id: "d", presentation: "auto" })
  instance.api.open()
  expect(matchesSheet()).toBe(sheet)
  expect(attrs(instance.part("content"))["data-presentation"]).toBe(
    sheet ? "sheet" : "dialog"
  )
})
