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
  const { errors } = await openBehaviors(page, "bind-scroll-picker")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("scroll picker: keys glide a wheel to an option, scrolling selects the one at the center, and offsets draw the drum", async ({
  page,
}) => {
  await openBehaviors(page, "bind-scroll-picker")
  const hour = page
    .locator('[data-example="behaviors/scroll-picker"]')
    .getByRole("listbox", { name: "Hour" })
  const option = (name: string) =>
    hour.getByRole("option", { name, exact: true })
  const offset = (name: string) =>
    option(name).evaluate((el) =>
      Number((el as HTMLElement).style.getPropertyValue("--picker-offset"))
    )
  await hour.scrollIntoViewIfNeeded()
  await expect(option("9")).toHaveAttribute("aria-selected", "true")
  await expect.poll(() => offset("9")).toBe(0)
  expect(await offset("10")).toBe(1)
  await option("9").focus()
  await page.keyboard.press("ArrowDown")
  await expect(option("10")).toHaveAttribute("aria-selected", "true")
  await expect.poll(() => offset("10")).toBe(0)
  await expect(lastLog(hour)).toHaveText("10:30")
  await hour.evaluate((el) => el.scrollBy({ top: 72 }))
  await expect(option("12")).toHaveAttribute("aria-selected", "true")
  await expect.poll(() => offset("12")).toBe(0)
  await expect(lastLog(hour)).toHaveText("12:30")
})
