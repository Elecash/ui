import { expect, type Locator, type Page } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

// Presses the middle of an element and moves the pointer by dx, dy, without letting go.
async function press(
  page: Page,
  target: Locator,
  dx: number,
  dy: number,
  at = { x: 0.5, y: 0.5 }
) {
  await target.scrollIntoViewIfNeeded()
  const box = (await target.boundingBox())!
  const x = box.x + box.width * at.x
  const y = box.y + box.height * at.y
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 10 })
}

// The newest line in an example's console.
const lastLog = (example: Locator) =>
  example
    .locator("xpath=ancestor::figure[1]")
    .locator('section[aria-label="Console"] li:not([aria-hidden])')
    .last()

const example = (page: Page, name: string) =>
  page.locator(`[data-example="behaviors/${name}"]`)

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-area")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("area: a press moves the thumb there, and arrows step it", async ({
  page,
}) => {
  await openBehaviors(page, "create-area")
  const thumb = page.getByRole("slider", { name: "Mix" })
  const pad = thumb.locator("..")
  await pad.scrollIntoViewIfNeeded()
  const box = (await pad.boundingBox())!
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.75)
  await expect(lastLog(example(page, "area"))).toHaveText(
    "Warmth 75, energy 25 (track-press)"
  )
  await page.keyboard.press("ArrowUp")
  await expect(lastLog(example(page, "area"))).toHaveText(
    "Warmth 75, energy 26 (step-key)"
  )
})

test("area color: the saved color changes when a drag ends, Reset sets it, and Lock stops changes", async ({
  page,
}) => {
  await openBehaviors(page, "create-area")
  const thumb = page.getByRole("slider", { name: "Color" })
  await expect(thumb).toHaveAttribute(
    "aria-valuetext",
    "60% saturation, 80% brightness"
  )
  const square = thumb.locator("..")
  const width = (await square.boundingBox())!.width
  await press(page, square, -width / 4, 0)
  await expect(thumb).toHaveAttribute(
    "aria-valuetext",
    "25% saturation, 50% brightness"
  )
  const log = lastLog(example(page, "area-color"))
  await expect(log).toHaveCount(0)
  await page.mouse.up()
  await expect(log).toHaveText("Saved 25% saturation, 50% brightness")
  await page.keyboard.press("ArrowRight")
  await expect(log).toHaveText("Saved 26% saturation, 50% brightness")
  await page.locator('[data-slot="color-reset"]').click()
  await expect(thumb).toHaveAttribute(
    "aria-valuetext",
    "60% saturation, 80% brightness"
  )
  await page.getByLabel("Lock").check()
  await expect(thumb).toHaveAttribute("aria-disabled", "true")
  await press(page, square, -width / 4, 0)
  await page.mouse.up()
  await expect(thumb).toHaveAttribute(
    "aria-valuetext",
    "60% saturation, 80% brightness"
  )
})
