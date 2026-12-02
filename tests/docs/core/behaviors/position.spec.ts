import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "position")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("position: the card opens at the press, and Escape closes it back to the map", async ({
  page,
}) => {
  await openBehaviors(page, "position")
  const map = page.getByRole("button", { name: "Map, press to drop a pin" })
  await map.scrollIntoViewIfNeeded()
  const box = (await map.boundingBox())!
  await page.mouse.click(box.x + 40, box.y + 30)
  const card = page.getByRole("dialog", { name: "Pin" })
  // Within a pixel: the page can scroll by a fraction.
  await expect(card).toContainText(/Pin at (39|40|41), (29|30|31)/)
  const at = (await card.boundingBox())!
  expect(Math.abs(at.x - (box.x + 40))).toBeLessThan(2)
  expect(Math.abs(at.y - (box.y + 34))).toBeLessThan(2)
  await page.keyboard.press("Escape")
  await expect(card).toBeHidden()
  await expect(map).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(card).toContainText("Pin at")
  await expect(card.getByRole("button", { name: "Done" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(card).toBeHidden()
  await expect(map).toBeFocused()
})

test("position options: the hint lands on the side asked, follows new options, and flips near the edge", async ({
  page,
}) => {
  await openBehaviors(page, "position")
  const target = page.locator('[data-slot="callout-target"]')
  const bubble = page.locator('[data-slot="callout-bubble"]')
  const arrow = page.locator('[data-slot="callout-arrow"]')
  await target.scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, -200))
  await expect(bubble).toHaveAttribute("data-side", "top")
  await expect(bubble).toHaveAttribute("data-align", "center")
  await expect(arrow).toHaveAttribute("data-side", "top")
  const gap = async () =>
    (await target.boundingBox())!.y -
    ((await bubble.boundingBox())!.y + (await bubble.boundingBox())!.height)
  await expect.poll(async () => Math.round(await gap())).toBe(8)
  await page.getByLabel("sideOffset").fill("30")
  await expect.poll(async () => Math.round(await gap())).toBe(30)
  await page.getByRole("combobox", { name: /^Side/ }).selectOption("right")
  await expect(bubble).toHaveAttribute("data-side", "right")
  await page.getByRole("combobox", { name: /^Align/ }).selectOption("start")
  await expect(bubble).toHaveAttribute("data-align", "start")
  // With the button near the top of the window, a hint on top flips below.
  await page.getByRole("combobox", { name: /^Side/ }).selectOption("top")
  await page.getByLabel("sideOffset").fill("8")
  await target.evaluate((el) =>
    window.scrollBy(0, el.getBoundingClientRect().top - 20)
  )
  await expect(bubble).toHaveAttribute("data-side", "bottom")
  await target.click()
  await expect(bubble).toHaveCount(0)
})
