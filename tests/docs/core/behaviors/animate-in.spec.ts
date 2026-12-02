import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "animate-in")
  await expect(page.locator("[data-example]")).toHaveCount(4)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("presence: a toast slides in, and leaves once it has faded out", async ({
  page,
}) => {
  await openBehaviors(page, "animate-in")
  const save = page.locator('[data-slot="toasts-add"]')
  await save.scrollIntoViewIfNeeded()
  await save.click()
  await save.click()
  const toasts = page.locator('[data-slot="toasts-toast"]')
  await expect(toasts).toHaveCount(2)
  await expect(toasts.first()).not.toHaveAttribute("data-starting-style")
  await toasts.first().locator('[data-slot="toasts-dismiss"]').click()
  await expect(toasts.first()).toHaveAttribute("data-ending-style", "")
  await expect(toasts).toHaveCount(1)
})
