import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-color-scheme")
  await expect(page.locator("[data-example]")).toHaveCount(4)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})
