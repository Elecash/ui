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
  const { errors } = await openBehaviors(page, "tree-checked-states")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("strategies: each lists its own nodes, a value reads across them, and a locked file stays", async ({
  page,
}) => {
  await openBehaviors(page, "tree-checked-states")
  const group = page.getByRole("group", { name: "Backup" })
  const box = (name: string) =>
    group.getByRole("checkbox", { name, exact: true })
  const value = lastLog(group)
  const strategy = (name: string) =>
    page
      .getByRole("radiogroup", { name: "Strategy" })
      .last()
      .getByRole("radio", { name })
  await box("Photos").click()
  await expect(value).toHaveText("Value: beach.jpg, city.jpg")
  await expect(box("Photos")).toHaveAttribute("aria-checked", "mixed")
  await expect(box("locked.jpg")).toHaveAttribute("aria-checked", "false")
  await box("notes.txt").click()
  await strategy("trunk").click()
  await expect(value).toHaveText("Value: beach.jpg, city.jpg, notes.txt")
  await box("locked.jpg").click({ force: true })
  await expect(box("locked.jpg")).toHaveAttribute("aria-checked", "false")
  await box("Photos").click()
  await expect(value).toHaveText("Value: notes.txt")
  await strategy("branch").click()
  await box("city.jpg").click()
  await expect(value).toHaveText("Value: city.jpg, notes.txt")
  await strategy("independent").click()
  await box("Photos").click()
  await expect(box("Photos")).toHaveAttribute("aria-checked", "true")
  await expect(box("beach.jpg")).toHaveAttribute("aria-checked", "false")
})
