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
  const { errors } = await openBehaviors(page, "create-lasso")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("lasso: a rectangle selects the shapes it touches, and Escape lets go", async ({
  page,
}) => {
  await openBehaviors(page, "create-lasso")
  const demo = page.locator('[data-example="behaviors/lasso"]')
  const surface = demo.getByLabel("Shapes")
  await surface.scrollIntoViewIfNeeded()
  const box = (await surface.boundingBox())!
  await page.mouse.move(box.x + 8, box.y + 8)
  await page.mouse.down()
  await page.mouse.move(box.x + 200, box.y + 70, { steps: 8 })
  await page.mouse.up()
  await expect(lastLog(surface)).toHaveText("Selected: Circle, Square")
  await page.mouse.move(box.x + 300, box.y + 200)
  await page.mouse.down()
  await page.mouse.move(box.x + 40, box.y + 100, { steps: 8 })
  await page.keyboard.press("Escape")
  await page.mouse.up()
  await expect(lastLog(surface)).toHaveText("Selected: Circle, Square")
})

test("lasso: locked photos stay out, and screen readers hear how many were selected", async ({
  page,
}) => {
  await openBehaviors(page, "create-lasso")
  const surface = page.locator('[data-slot="photos"]')
  await surface.scrollIntoViewIfNeeded()
  const box = (await surface.boundingBox())!
  await page.mouse.move(box.x + 4, box.y + 4)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 4, box.y + box.height - 4, {
    steps: 8,
  })
  await page.mouse.up()
  await expect(surface.locator("[data-selected]")).toHaveCount(4)
  await expect(
    surface.locator("[data-selected]").filter({ hasText: "City" })
  ).toHaveCount(0)
  await expect(page.locator("[data-ui-sdk-announcer='']")).toHaveText(
    "4 photos selected"
  )
})
