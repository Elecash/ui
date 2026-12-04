import type { Page } from "@playwright/test"
import { expect, test } from "../fixtures"

const dialog = (page: Page) =>
  page.getByRole("dialog", { name: "Profile settings" })

async function openDialog(page: Page) {
  await page.getByRole("button", { name: "Edit profile" }).click()
  await expect(dialog(page)).toBeVisible()
}

test("pressing the backdrop with a menu open in the dialog closes only the menu", async ({
  page,
  open,
}) => {
  await open("dialog-nested-menu")
  await openDialog(page)
  await page.getByRole("button", { name: "Options" }).click()
  const menu = page.getByRole("menu")
  await expect(menu).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(menu).toBeHidden()
  await expect(dialog(page)).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(dialog(page)).toBeHidden()
})

test("pressing the backdrop with a modal popover open in the dialog closes only the popover", async ({
  page,
  open,
}) => {
  await open("dialog-nested-menu")
  await openDialog(page)
  await page.getByRole("button", { name: "Details" }).click()
  const popover = page.getByRole("dialog", { name: "Profile details" })
  await expect(popover).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(popover).toBeHidden()
  await expect(dialog(page)).toBeVisible()
})
