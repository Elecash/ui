import { readFileSync } from "node:fs"
import { expect, test } from "vitest"
import { edgeRule } from "../src/components/slider/slider-edge"
import { mirrorRule } from "../src/foundation/lists/item-icon"
import { hiddenRule } from "../src/foundation/platform/style"

const compact = (css: string) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim()

// The rules inside a style's `@layer ui-sdk { }` block.
const inner = (css: string) =>
  compact(css).replace(/^@layer ui-sdk\{(.*)\}$/, "$1")

test("layer.css declares the layer before any rule", () => {
  const css = compact(
    readFileSync(new URL("../src/layer.css", import.meta.url), "utf8")
  )
  expect(css.startsWith("@layer ui-sdk;")).toBe(true)
})

test("layer.css holds the rules ui-sdk adds before markup hydrates", () => {
  const css = compact(
    readFileSync(new URL("../src/layer.css", import.meta.url), "utf8")
  )
  for (const rule of [hiddenRule, mirrorRule, edgeRule]) {
    expect(css).toContain(inner(rule))
  }
})
