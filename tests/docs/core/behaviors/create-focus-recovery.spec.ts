import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-focus-recovery")
  await expect(page.locator("[data-example]")).toHaveCount(4)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("focus recovery: deleting the focused task focuses the one in its place", async ({
  page,
}) => {
  await openBehaviors(page, "create-focus-recovery")
  const list = page.getByRole("list", { name: "Tasks" })
  await list.getByRole("listitem").filter({ hasText: "Add examples" }).focus()
  await page.keyboard.press("Delete")
  await expect(
    list.getByRole("listitem").filter({ hasText: "Fix the links" })
  ).toBeFocused()
  await page.keyboard.press("End")
  await page.keyboard.press("Delete")
  await expect(
    list.getByRole("listitem").filter({ hasText: "Fix the links" })
  ).toBeFocused()
})
