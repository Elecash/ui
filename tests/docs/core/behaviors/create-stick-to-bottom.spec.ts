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
  const { errors } = await openBehaviors(page, "create-stick-to-bottom")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("stick to bottom: follows new lines, lets go on scroll up, and jumps back", async ({
  page,
}) => {
  await openBehaviors(page, "create-stick-to-bottom")
  const demo = page.locator('[data-example="behaviors/stick-to-bottom"]')
  const log = demo.getByRole("log", { name: "Build output" })
  await log.scrollIntoViewIfNeeded()
  const gap = () =>
    log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)
  await expect(log.getByText("(12/80)")).toBeAttached()
  await expect.poll(gap).toBeLessThan(4)
  const jump = demo.getByRole("button", { name: "Jump to latest" })
  await expect(jump).toBeHidden()
  await log.hover()
  await page.mouse.wheel(0, -200)
  await expect(jump).toBeVisible()
  await expect(log.getByText("(22/80)")).toBeAttached()
  expect(await gap()).toBeGreaterThan(40)
  await jump.click()
  await expect.poll(gap).toBeLessThan(4)
  await expect(jump).toBeHidden()
})

test("stick chat: opens at the top, follows once at the end, keeps the view on older messages, and lets go", async ({
  page,
}) => {
  await openBehaviors(page, "create-stick-to-bottom")
  const log = page.getByRole("log", { name: "Thread" })
  const status = lastLog(log)
  const action = (text: string) =>
    page.locator('[data-slot="thread-action"]', { hasText: text })
  const gap = () =>
    log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)
  await log.scrollIntoViewIfNeeded()
  expect(await log.evaluate((el) => el.scrollTop)).toBe(0)
  await log.evaluate((el) => (el.scrollTop = el.scrollHeight))
  await expect(status).toHaveText("Following, at the end")
  await action("Send").click()
  await expect(log.getByText("Message 13")).toBeAttached()
  await expect.poll(gap).toBeLessThan(4)
  await log.evaluate((el) => (el.scrollTop = 40))
  const top = await log
    .getByText("Message 3", { exact: true })
    .evaluate((el) => el.getBoundingClientRect().top)
  await action("Load Older").click()
  await expect(log.getByText("Older 5")).toBeAttached()
  await expect
    .poll(() =>
      log
        .getByText("Message 3", { exact: true })
        .evaluate((el) => el.getBoundingClientRect().top)
    )
    .toBeCloseTo(top, 0)
  await log.evaluate((el) => (el.scrollTop = el.scrollHeight))
  await expect(status).toHaveText("Following, at the end")
  await action("Let Go").click()
  await expect(status).toHaveText("Not following, at the end")
  // Within 48 pixels of the end still counts as there, so it takes two.
  await action("Send").click()
  await action("Send").click()
  await expect(status).toHaveText("Not following, new below")
})
