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
  const { errors } = await openBehaviors(page, "create-cell-range")
  await expect(page.locator("[data-example]")).toHaveCount(6)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("cell range: Shift with the arrows grows the range, and the total follows", async ({
  page,
}) => {
  await openBehaviors(page, "create-cell-range")
  const grid = page.getByRole("grid", { name: "Numbers" })
  await grid.getByRole("gridcell", { name: "4", exact: true }).click()
  await expect(page.getByText("Total: 4")).toBeVisible()
  await page.keyboard.press("Shift+ArrowRight")
  await page.keyboard.press("Shift+ArrowDown")
  await expect(page.getByText("Total: 77")).toBeVisible()
  await expect(grid.locator('[aria-selected="true"]')).toHaveCount(4)
})

test("cell range: a drag paints the range", async ({ page }) => {
  await openBehaviors(page, "create-cell-range")
  const grid = page.getByRole("grid", { name: "Numbers" })
  await grid.scrollIntoViewIfNeeded()
  const from = (await grid
    .getByRole("gridcell", { name: "15", exact: true })
    .boundingBox())!
  const to = (await grid
    .getByRole("gridcell", { name: "5", exact: true })
    .boundingBox())!
  await page.mouse.move(from.x + 10, from.y + 10)
  await page.mouse.down()
  await page.mouse.move(to.x + 10, to.y + 10, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByText("Total: 56")).toBeVisible()
})

test("cell range from code: columns, rows, a block and everything, named and counted", async ({
  page,
}) => {
  await openBehaviors(page, "create-cell-range")
  const grid = page.getByRole("grid", { name: "Ledger" })
  const summary = page.locator("[data-summary]")
  await page.getByRole("button", { name: "Column B" }).click()
  await expect(summary).toHaveText("B1:B3, 1 over 10")
  await page.getByRole("button", { name: "Rows 1 and 2" }).click()
  await expect(summary).toHaveText("A1:D2, 4 over 10")
  await page.getByRole("button", { name: "B2 to C3" }).click()
  await expect(grid.locator('[aria-selected="true"]')).toHaveCount(4)
  await expect(summary).toHaveText("B2:C3, 2 over 10")
  await page.getByRole("button", { name: "All", exact: true }).click()
  await expect(summary).toHaveText("A1:D3, 5 over 10")
  await grid.getByRole("gridcell", { name: "8", exact: true }).click()
  await page.keyboard.press("Shift+ArrowDown")
  await expect(page.locator("[data-ui-sdk-announcer='']")).toHaveText(
    "B1 to B2 selected"
  )
})

test("cell range clipboard: copy the range as tabs, and paste it from another cell", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await openBehaviors(page, "create-cell-range")
  const grid = page.getByRole("grid", { name: "Prices" })
  const copied = lastLog(grid)
  await grid.getByRole("gridcell", { name: "Tea" }).click()
  await page.keyboard.press("Shift+ArrowRight")
  await page.keyboard.press("Shift+ArrowDown")
  await page.keyboard.press("ControlOrMeta+c")
  await expect(copied).toHaveText('Copied "Tea\\t3\\nCoffee\\t4"')
  const rows = grid.getByRole("row")
  await rows.nth(3).getByRole("gridcell").first().click()
  await page.keyboard.press("ControlOrMeta+v")
  await expect(rows.nth(3).getByRole("gridcell")).toHaveText(["Tea", "3", ""])
  await page.getByRole("button", { name: "Copy Whole Sheet" }).click()
  await expect(copied).toContainText("Cake\\t5\\t4")
})
