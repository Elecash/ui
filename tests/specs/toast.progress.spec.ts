import type { Locator } from "@playwright/test"
import { expect, test } from "../fixtures"
import { toastProgressFixture as f } from "../fixtures/toast-progress"

// A toast's progress part: a bar the app animates over `--toast-duration`.

test.beforeEach(async ({ open }) => {
  await open("toast-progress")
})

// How far the bar's CSS animation has run, in ms.
const elapsed = (bar: Locator) =>
  bar.evaluate((el) => Number(el.getAnimations()[0]?.currentTime ?? -1))

test("a toast that times out shows a progress bar, hidden from assistive technology", async ({
  page,
}) => {
  await page.getByRole("button", { name: f.show }).click()
  const toast = page.getByRole("listitem", { name: f.title })
  const bar = toast.locator('[data-slot="toast-progress"]')
  await expect(bar).toBeVisible()
  await expect(bar).toHaveAttribute("aria-hidden", "true")
  await expect.poll(() => elapsed(bar)).toBeGreaterThan(0)
})

test("a toast that stays shows no progress bar", async ({ page }) => {
  await page.getByRole("button", { name: f.keep }).click()
  const toast = page.getByRole("listitem", { name: f.kept })
  await expect(toast).toBeVisible()
  await expect(toast.locator('[data-slot="toast-progress"]')).toBeHidden()
})

test("the progress bar pauses with the timer", async ({ page }) => {
  await page.getByRole("button", { name: f.show }).click()
  const toast = page.getByRole("listitem", { name: f.title })
  const bar = toast.locator('[data-slot="toast-progress"]')
  await toast.hover()
  await expect(bar).toHaveAttribute("data-paused", "")
  // The pause takes effect with the next frame's styles.
  await page.waitForTimeout(100)
  const held = await elapsed(bar)
  await page.waitForTimeout(300)
  // A paused animation's clock still drifts by a few microseconds.
  expect(await elapsed(bar)).toBeCloseTo(held, 0)
  await page.getByRole("button", { name: f.keep }).hover()
  await expect(bar).not.toHaveAttribute("data-paused", "")
})

test("an update takes the progress bar back to its start", async ({ page }) => {
  await page.getByRole("button", { name: f.show }).click()
  const bar = page
    .getByRole("listitem", { name: f.title })
    .locator('[data-slot="toast-progress"]')
  await expect.poll(() => elapsed(bar)).toBeGreaterThan(600)
  await page.getByRole("button", { name: f.update }).click()
  const updated = page
    .getByRole("listitem", { name: f.updated })
    .locator('[data-slot="toast-progress"]')
  await expect(updated).toBeVisible()
  expect(await elapsed(updated)).toBeLessThan(400)
})

test("a progress bar that mounts late starts from the time already gone", async ({
  page,
}) => {
  await page.getByRole("button", { name: f.bar }).click()
  await page.getByRole("button", { name: f.show }).click()
  const toast = page.getByRole("listitem", { name: f.title })
  await expect(toast).toBeVisible()
  await page.waitForTimeout(1200)
  await page.getByRole("button", { name: f.bar }).click()
  const bar = toast.locator('[data-slot="toast-progress"]')
  await expect(bar).toBeVisible()
  expect(await elapsed(bar)).toBeGreaterThan(1000)
})

test("a toast dismissed while its progress is paused leaves at once", async ({
  page,
}) => {
  await page.getByRole("button", { name: f.show }).click()
  const toast = page.getByRole("listitem", { name: f.title })
  await toast.hover()
  await expect(toast.locator('[data-slot="toast-progress"]')).toHaveAttribute(
    "data-paused",
    ""
  )
  await toast.focus()
  await page.keyboard.press("Escape")
  await expect(toast).toHaveCount(0, { timeout: 1500 })
})
