import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

const css = readFileSync(new URL("../src/web.css", import.meta.url), "utf8")

// A grey `oklch(L 0 0)` has a relative luminance of L cubed.
function luminance(name: string) {
  const grey = String.raw`oklch\(([\d.]+) 0 0\)`
  const match = css.match(
    new RegExp(`${name}: light-dark\\(${grey}, ${grey}\\)`)
  )
  if (!match) {
    throw new Error(`${name} isn't a grey light-dark() pair`)
  }
  return { light: Number(match[1]) ** 3, dark: Number(match[2]) ** 3 }
}

const contrast = (a: number, b: number) =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

// The browser's dark canvas, behind controls on a page that sets no background.
const canvas = ((18 / 255 + 0.055) / 1.055) ** 2.4

test.each(["--ui-input", "--ui-ring", "--ui-ring-border"])(
  "%s reaches 3:1 on the page and in a popup, light and dark",
  (name) => {
    const edge = luminance(name)
    const background = luminance("--ui-background")
    expect(contrast(edge.light, background.light)).toBeGreaterThanOrEqual(3)
    expect(contrast(edge.dark, background.dark)).toBeGreaterThanOrEqual(3)
    expect(contrast(edge.dark, canvas)).toBeGreaterThanOrEqual(3)
  }
)

test("a highlighted item's outline reaches 3:1 on the item's own fill", () => {
  const ring = luminance("--ui-ring")
  const fill = luminance("--ui-muted")
  expect(contrast(ring.light, fill.light)).toBeGreaterThanOrEqual(3)
  expect(contrast(ring.dark, fill.dark)).toBeGreaterThanOrEqual(3)
  expect(css).toMatch(
    /\[data-modality="keyboard"\] &\[data-highlighted\]:not\(\[data-open\], :focus\) \{\s*outline: 2px solid var\(--ui-ring\);/
  )
})

test("every option that can be highlighted is styled as an item", () => {
  for (const slot of [
    "select-select-all",
    "combobox-select-all",
    "combobox-create",
  ]) {
    expect(css).toContain(`[data-slot="${slot}"],`)
  }
})
