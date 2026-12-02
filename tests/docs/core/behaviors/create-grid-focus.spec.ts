import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-grid-focus")
  await expect(page.locator("[data-example]")).toHaveCount(7)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("grid focus: arrows move by row and column, Control+End to the last seat", async ({
  page,
}) => {
  await openBehaviors(page, "create-grid-focus")
  const grid = page.getByRole("grid", { name: "Seats" })
  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1)
  await grid.getByRole("gridcell", { name: "Seat A1" }).focus()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowRight")
  await expect(grid.getByRole("gridcell", { name: "Seat B2" })).toBeFocused()
  await page.keyboard.press("Control+End")
  await expect(grid.getByRole("gridcell", { name: "Seat C6" })).toBeFocused()
})

test("grid focus: the arrows skip taken seats, and the active seat stays marked", async ({
  page,
}) => {
  await openBehaviors(page, "create-grid-focus")
  const grid = page.getByRole("grid", { name: "Theater" })
  await grid.getByRole("gridcell", { name: "Seat A1", exact: true }).focus()
  await page.keyboard.press("ArrowRight")
  await expect(grid.getByRole("gridcell", { name: "Seat A4" })).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await expect(grid.getByRole("gridcell", { name: "Seat C4" })).toBeFocused()
  await page.keyboard.press("Home")
  await expect(grid.getByRole("gridcell", { name: "Seat C2" })).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(grid.getByRole("gridcell", { name: "Seat C2" })).toHaveAttribute(
    "data-active",
    ""
  )
  await expect(grid.locator("[data-active]")).toHaveCount(1)
})

test("grid focus: Shift with the arrows stretches a range, and a plain move starts over", async ({
  page,
}) => {
  await openBehaviors(page, "create-grid-focus")
  const grid = page.getByRole("grid", { name: "Sheet" })
  const selected = grid.locator('[aria-selected="true"]')
  await grid.getByRole("gridcell", { name: "A1" }).click()
  await page.keyboard.press("Shift+ArrowRight")
  await page.keyboard.press("Shift+ArrowDown")
  await expect(selected).toHaveText(["A1", "B1", "A2", "B2"])
  await page.keyboard.press("ArrowRight")
  await expect(selected).toHaveText(["C2"])
  await grid
    .getByRole("gridcell", { name: "D4" })
    .click({ modifiers: ["Shift"] })
  await expect(selected).toHaveCount(6)
})

test("grid focus: the window slides to rows that aren't rendered, and Page Down moves a page", async ({
  page,
}) => {
  await openBehaviors(page, "create-grid-focus")
  const grid = page.getByRole("grid", { name: "Departures" })
  const firstRow = grid.getByRole("row").first()
  await expect(grid.getByRole("row")).toHaveCount(6)
  await grid.getByRole("gridcell", { name: "06:35" }).click()
  await page.keyboard.press("ArrowDown")
  await expect(grid.getByRole("gridcell", { name: "06:42" })).toBeFocused()
  await expect(firstRow).toHaveAttribute("aria-rowindex", "2")
  await page.keyboard.press("PageDown")
  await expect(grid.getByRole("gridcell", { name: "07:24" })).toBeFocused()
  await expect(firstRow).toHaveAttribute("aria-rowindex", "8")
  await page.keyboard.press("Control+End")
  await expect(firstRow).toHaveAttribute("aria-rowindex", "95")
  await expect(grid.getByRole("row").last()).toHaveAttribute(
    "aria-rowindex",
    "100"
  )
  await expect(grid.locator(":focus")).toHaveText("Platform 4")
})

test("grid focus: each option links to its explanation", async ({ page }) => {
  await openBehaviors(page, "create-grid-focus")
  for (const label of ["GridFocusOptions"]) {
    const table = page.getByLabel(label, { exact: true })
    const fields = table.locator("dt")
    const links = table.getByRole("link")
    await expect(fields).not.toHaveCount(0)
    await expect(links).toHaveCount(await fields.count())
    for (const link of await links.all()) {
      const id = (await link.getAttribute("href"))!.slice(1)
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1)
    }
  }
})
