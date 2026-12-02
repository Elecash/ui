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
  const { errors } = await openBehaviors(page, "bind-panel")
  await expect(page.locator("[data-example]")).toHaveCount(6)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("panel: a question opens its answer with a height animation, and closes again", async ({
  page,
}) => {
  await openBehaviors(page, "bind-panel")
  const example = page.locator('[data-example="behaviors/panel"]')
  const trigger = example.getByRole("button", { name: "Can I get a refund?" })
  await trigger.scrollIntoViewIfNeeded()
  const answer = example.getByText("within 30 days")
  await expect(answer).toHaveCount(0)
  await trigger.click()
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await expect(answer).toBeVisible()
  const region = example
    .getByRole("region")
    .filter({ hasText: "within 30 days" })
  await expect
    .poll(() =>
      region.evaluate((el) => el.style.getPropertyValue("--panel-height"))
    )
    .toBe("auto")
  await trigger.click()
  await expect(trigger).toHaveAttribute("aria-expanded", "false")
  await expect(region).toHaveAttribute("data-ending-style", "")
  await expect(answer).toHaveCount(0)
})

test("findable panels: the first opens with the page, find in page opens one, and Open all opens the rest at once", async ({
  page,
}) => {
  await openBehaviors(page, "bind-panel")
  const trigger = (version: string) =>
    page.getByRole("button", { name: `Version ${version}` })
  const panel = (text: string) =>
    page.getByRole("region", { includeHidden: true }).filter({ hasText: text })
  await trigger("3.0").scrollIntoViewIfNeeded()
  await expect(trigger("3.0")).toHaveAttribute("aria-expanded", "true")
  await expect(panel("Dark mode")).toBeVisible()
  // Closed sections stay in the page, findable.
  await expect(panel("offline")).toHaveAttribute("hidden", "until-found")
  await panel("offline").evaluate((el) =>
    el.dispatchEvent(new Event("beforematch"))
  )
  await expect(trigger("2.4")).toHaveAttribute("aria-expanded", "true")
  await expect(lastLog(trigger("2.4"))).toHaveText("Version 2.4 opened")
  await trigger("2.4").click()
  await expect(panel("offline")).toHaveAttribute("data-ending-style", "")
  await expect(lastLog(trigger("2.4"))).toHaveText("Version 2.4 closed")
  await expect(panel("offline")).toHaveAttribute("hidden", "until-found")
  await page.locator('[data-slot="notes-expand"]').click()
  await expect(trigger("2.3")).toHaveAttribute("aria-expanded", "true")
  await expect(panel("PDF")).not.toHaveAttribute("data-starting-style")
  await expect(panel("PDF")).toBeVisible()
})

test("findable: hidden text stays findable, and a match shows it", async ({
  page,
}) => {
  await openBehaviors(page, "bind-panel")
  const toggle = page.locator('[data-slot="recipe-toggle"]')
  const method = page.locator('[data-slot="recipe-method"]')
  await toggle.scrollIntoViewIfNeeded()
  await expect(page.locator("[data-findable]")).toHaveText(
    "Find in page can show the method."
  )
  await expect(method).toHaveAttribute("hidden", "until-found")
  await method.evaluate((el) => el.dispatchEvent(new Event("beforematch")))
  await expect(toggle).toHaveText("Hide Method")
  await expect(method).toBeVisible()
  await toggle.click()
  await expect(method).toHaveAttribute("hidden", "until-found")
})
