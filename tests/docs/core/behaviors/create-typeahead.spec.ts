import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-typeahead")
  await expect(page.locator("[data-example]")).toHaveCount(7)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("typeahead: typing steps through matches and jumps to a longer one", async ({
  page,
}) => {
  await openBehaviors(page, "create-typeahead")
  const demo = page.locator('[data-example="behaviors/typeahead"]')
  const list = demo.getByRole("listbox", { name: "Fruit" })
  await list.getByRole("option", { name: "Apple" }).focus()
  await page.keyboard.press("p")
  await expect(list.getByRole("option", { name: "Peach" })).toBeFocused()
  await page.keyboard.press("p")
  await expect(list.getByRole("option", { name: "Pear" })).toBeFocused()
  await page.waitForTimeout(600)
  await page.keyboard.type("pl")
  await expect(list.getByRole("option", { name: "Plum" })).toBeFocused()
})
