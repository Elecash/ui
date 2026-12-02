import { expect, type Locator } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

// The newest line in an example's console.
const lastLog = (example: Locator) =>
  example
    .locator("xpath=ancestor::figure[1]")
    .locator('section[aria-label="Console"] li:not([aria-hidden])')
    .last()

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "gestures")
  await expect(page.locator("[data-example]")).toHaveCount(6)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("gestures: a throw lands past where the pointer let go, and keys step", async ({
  page,
}) => {
  await openBehaviors(page, "gestures")
  const thumb = page.getByRole("slider", { name: "Fan speed" })
  await thumb.scrollIntoViewIfNeeded()
  const box = (await thumb.boundingBox())!
  const y = box.y + box.height / 2
  // A slow drag a little way lands on the next speed.
  await page.mouse.move(box.x + box.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 60, y, { steps: 20 })
  await page.waitForTimeout(150)
  await page.mouse.up()
  await expect(thumb).toHaveAttribute("aria-valuetext", "Low")
  await expect(thumb).not.toHaveAttribute("data-dragging")
  // A quick flick the same distance coasts on to the end.
  const at = (await thumb.boundingBox())!
  await page.mouse.move(at.x + at.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(at.x + at.width / 2 + 20, y, { steps: 2 })
  await page.mouse.move(at.x + at.width / 2 + 60, y, { steps: 2 })
  await page.mouse.up()
  await expect(thumb).toHaveAttribute("aria-valuetext", "High")
  await thumb.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(thumb).toHaveAttribute("aria-valuetext", "Medium")
  await page.keyboard.press("Home")
  await expect(thumb).toHaveAttribute("aria-valuetext", "Off")
})

test("rubber band: a pull stretches less past the top, refreshes past the line and springs back", async ({
  page,
}) => {
  await openBehaviors(page, "gestures")
  const list = page.getByRole("list", { name: "Inbox" })
  await list.scrollIntoViewIfNeeded()
  const box = (await list.boundingBox())!
  const x = box.x + box.width / 2
  const pulled = () =>
    list.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42)
  // A pull of 150 pixels shows as less.
  await page.mouse.move(x, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(x, box.y + 170, { steps: 15 })
  const shown = await pulled()
  expect(shown).toBeGreaterThan(48)
  expect(shown).toBeLessThan(150)
  await page.waitForTimeout(100)
  await page.mouse.up()
  await expect(lastLog(list)).toHaveText("Let go at 0.00 px/ms")
  await expect(list).toHaveAttribute("aria-busy", "true")
  await expect(lastLog(list)).toHaveText("Refreshed 1 time")
  await expect.poll(pulled).toBe(0)
  // A short pull held still springs back without refreshing.
  await page.mouse.move(x, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(x, box.y + 50, { steps: 5 })
  await page.waitForTimeout(100)
  await page.mouse.up()
  await expect.poll(pulled).toBe(0)
  await expect(lastLog(list)).toHaveText("Let go at 0.00 px/ms")
  await page.locator('[data-slot="inbox-refresh"]').click()
  await expect(lastLog(list)).toHaveText("Refreshed 2 times")
})

test("sector: a stroke picks the reaction it points at, and a short one picks nothing", async ({
  page,
}) => {
  await openBehaviors(page, "gestures")
  const handle = page.locator('[data-slot="react-handle"]')
  await handle.scrollIntoViewIfNeeded()
  const box = (await handle.boundingBox())!
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  // Straight right is the second wedge's.
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(cx + 40, cy, { steps: 5 })
  await expect(page.getByRole("button", { name: "Celebrate" })).toHaveAttribute(
    "data-pointing",
    ""
  )
  await page.mouse.up()
  await expect(page.getByRole("button", { name: "Celebrate" })).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  // Within the dead zone, nothing.
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(cx - 10, cy - 10, { steps: 3 })
  await page.mouse.up()
  await expect(page.getByRole("button", { name: "Celebrate" })).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await page.getByRole("button", { name: "Love" }).click()
  await expect(page.getByRole("button", { name: "Love" })).toHaveAttribute(
    "aria-pressed",
    "true"
  )
})
