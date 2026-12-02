import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-inline-edit")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("inline edit: Enter renames, Escape puts the name back, and typing starts over", async ({
  page,
}) => {
  await openBehaviors(page, "create-inline-edit")
  const list = page.getByRole("list", { name: "Playlists" })
  const first = list.getByRole("listitem").first()
  await first.focus()
  await page.keyboard.press("Enter")
  const input = page.getByLabel("Playlist name")
  await expect(input).toBeFocused()
  await expect(input).toHaveValue("Morning run")
  await page.keyboard.type("Evening walk")
  await page.keyboard.press("Enter")
  await expect(first).toHaveText("Evening walk")
  await expect(first).toBeFocused()

  await page.keyboard.press("ArrowDown")
  const second = list.getByRole("listitem").nth(1)
  await expect(second).toBeFocused()
  await page.keyboard.type("L")
  await expect(input).toHaveValue("L")
  await page.keyboard.press("Escape")
  await expect(second).toHaveText("Deep focus")
  await expect(second).toBeFocused()

  await second.dblclick()
  await page.keyboard.press("ControlOrMeta+A")
  await page.keyboard.press("Backspace")
  await page.keyboard.press("Enter")
  await expect(input).toBeFocused()
})

test("inline edit fields: Tab saves and moves on, a price must be a number, the SKU is read-only, and Rename starts", async ({
  page,
}) => {
  await openBehaviors(page, "create-inline-edit")
  const list = page.getByRole("list", { name: "Product" })
  const field = (name: string) =>
    list.getByRole("listitem", { name, exact: true })
  const input = list.getByLabel("Value")
  await field("Name").focus()
  await page.keyboard.press("Enter")
  await expect(input).toHaveValue("Desk lamp")
  await page.keyboard.type("Floor lamp")
  await page.keyboard.press("Tab")
  await expect(field("Name")).toContainText("Floor lamp")
  await expect(field("Price")).toBeFocused()
  await page.keyboard.type("x")
  await page.keyboard.press("Enter")
  await expect(input).toBeFocused()
  await page.keyboard.press("ControlOrMeta+A")
  await page.keyboard.type("59")
  await page.keyboard.press("Enter")
  await expect(field("Price")).toContainText("$59")
  await field("SKU").focus()
  await page.keyboard.press("Enter")
  await expect(input).toHaveCount(0)
  await page.locator('[data-slot="product-rename"]').click()
  await expect(input).toBeFocused()
  await expect(input).toHaveValue("Floor lamp")
  await page.keyboard.press("Escape")
  await expect(input).toHaveCount(0)
})
