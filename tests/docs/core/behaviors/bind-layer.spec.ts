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
  const { errors } = await openBehaviors(page, "bind-layer")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("layer: Escape closes our menu first, then your panel", async ({
  page,
}) => {
  await openBehaviors(page, "bind-layer")
  const trigger = page.getByRole("button", { name: "Share", exact: true })
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()
  const panel = page.getByRole("dialog", { name: "Share" })
  await expect(panel).toBeVisible()
  await panel.getByRole("button", { name: "Can view" }).click()
  const menu = page.getByRole("menu")
  await expect(menu).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await expect(panel).toBeVisible()
  await panel.getByRole("button", { name: "Can view" }).click()
  await menu.getByRole("menuitem", { name: "Can edit" }).click()
  await expect(panel).toBeVisible()
  await expect(panel.getByRole("button", { name: "Can edit" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(panel).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("modal layer: a press outside only closes it, the window blurring closes it, and the player stays usable", async ({
  page,
}) => {
  await openBehaviors(page, "bind-layer")
  const example = page.locator('[data-example="behaviors/layer-modal"]')
  const trigger = page.locator('[data-slot="timer-trigger"]')
  const panel = page.locator('[data-slot="timer-panel"]')
  const counter = page.getByRole("button", { name: /^Count \d+$/ })
  const closed = lastLog(example)
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()
  await expect(panel).toBeVisible()
  // The player works over the panel, and doesn't close it.
  await page.getByRole("button", { name: "Pause" }).click()
  await expect(example.getByText("Paused")).toBeVisible()
  await expect(panel).toBeVisible()
  await counter.click()
  await expect(panel).toHaveCount(0)
  await expect(counter).toHaveText("Count 0")
  await expect(closed).toHaveText("Dismissed by outside-press")
  await example.getByRole("checkbox", { name: "Modal" }).uncheck()
  await trigger.click()
  await counter.click()
  await expect(panel).toHaveCount(0)
  await expect(counter).toHaveText("Count 1")
  await trigger.click()
  await page.locator('[data-slot="timer-done"]').click()
  await expect(closed).toHaveText("Closed by done-press")
  await trigger.click()
  await expect(panel).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event("blur")))
  await expect(panel).toHaveCount(0)
  await expect(closed).toHaveText("Dismissed by window-blur")
})
