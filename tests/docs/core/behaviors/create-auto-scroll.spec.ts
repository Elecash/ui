import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-auto-scroll")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("auto scroll: a bookmark held near the bottom scrolls the chapters and lands where it's let go", async ({
  page,
}) => {
  await openBehaviors(page, "create-auto-scroll")
  const chapters = page.getByRole("list", { name: "Chapters" })
  const bookmark = page.getByRole("button", { name: "Bookmark" })
  await chapters.scrollIntoViewIfNeeded()
  const from = (await bookmark.boundingBox())!
  const box = (await chapters.boundingBox())!
  await page.mouse.move(from.x + 10, from.y + 10)
  await page.mouse.down()
  await page.mouse.move(box.x + 40, box.y + box.height - 8, { steps: 10 })
  await expect
    .poll(() => chapters.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(100)
  await expect(chapters.locator("[data-over]")).toHaveCount(1)
  await page.mouse.up()
  const log = page
    .locator('[data-example="behaviors/auto-scroll"]')
    .locator("xpath=ancestor::figure[1]")
    .locator('section[aria-label="Console"] li:not([aria-hidden])')
    .last()
  await expect(log).toHaveText(/^Bookmarked Chapter \d+$/)
  await expect(log).not.toHaveText("Bookmarked Chapter 5")
})
