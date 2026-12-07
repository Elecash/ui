// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"
import { checkbox } from "../src/components/checkbox/checkbox"
import { checkboxGroup } from "../src/components/checkbox/checkbox-group"
import { fileInput } from "../src/components/file-input/file-input"
import { radioGroup } from "../src/components/radio/radio"
import { select } from "../src/components/select/select"
import { tokenInput } from "../src/components/token-input/token-input"
import { attrs } from "../src/foundation/kernel/part"
import { edgeRule } from "../src/components/slider/slider-edge"
import { rangeInputRule } from "../src/components/slider/slider-style"
import { otpInputRule } from "../src/components/otp-input/otp-input-style"
import { hiddenInputRule, hiddenInputStyle } from "../src/foundation/forms/form"
import { mirrorRule } from "../src/foundation/lists/item-icon"
import { hiddenRule } from "../src/foundation/platform/style"

const layerCss = path.resolve(import.meta.dirname, "../src/layer.css")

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
  const css = compact(readFileSync(layerCss, "utf8"))
  expect(css.startsWith("@layer ui-sdk;")).toBe(true)
})

test("layer.css holds the rules ui-sdk adds before markup hydrates", () => {
  const css = compact(readFileSync(layerCss, "utf8"))
  for (const rule of [
    hiddenRule,
    mirrorRule,
    edgeRule,
    hiddenInputRule,
    rangeInputRule,
    otpInputRule,
  ]) {
    expect(css).toContain(inner(rule))
  }
})

test("every native input its inline style hides matches the layer.css rule", () => {
  const selector = inner(hiddenInputRule).replace(/\{.*$/, "")
  const inputs = [
    ["input", checkboxGroup({ id: "g" }).part("group-input")],
    ["input", fileInput({ id: "f" }).part("input")],
    ["input", radioGroup({ id: "r" }).part("input", { value: "a" })],
    ["textarea", tokenInput({ id: "t" }).part("form-input")],
    ["input", checkbox({ id: "c" }).part("input")],
    ["textarea", select({ id: "s" }).part("form-input")],
  ] as const
  for (const [tag, part] of inputs) {
    const own = attrs(part)
    expect(own.style).toBe(hiddenInputStyle)
    const el = document.createElement(tag)
    for (const [name, value] of Object.entries(own)) {
      if (value !== undefined && name !== "style") {
        el.setAttribute(name, String(value))
      }
    }
    expect(el.matches(selector)).toBe(true)
  }
})
