import { expect, type Locator, type Page } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

// Presses the middle of an element and moves the pointer by dx, dy, without letting go.
async function press(
  page: Page,
  target: Locator,
  dx: number,
  dy: number,
  at = { x: 0.5, y: 0.5 }
) {
  await target.scrollIntoViewIfNeeded()
  const box = (await target.boundingBox())!
  const x = box.x + box.width * at.x
  const y = box.y + box.height * at.y
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 10 })
}

// The newest line in an example's console.
const lastLog = (example: Locator) =>
  example
    .locator("xpath=ancestor::figure[1]")
    .locator('section[aria-label="Console"] li:not([aria-hidden])')
    .last()

const example = (page: Page, name: string) =>
  page.locator(`[data-example="behaviors/${name}"]`)

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-swipe-actions")
  await expect(page.locator("[data-example]")).toHaveCount(6)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("swipe actions: Left opens a row's actions, and a swipe shows them too", async ({
  page,
}) => {
  await openBehaviors(page, "create-swipe-actions")
  const list = page.getByRole("list", { name: "Messages" })
  const row = list.getByRole("listitem").first()
  await row.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(row).toHaveAttribute("data-open", "end")
  await page.keyboard.press("Escape")
  await expect(row).not.toHaveAttribute("data-open")
  const second = list.getByRole("listitem").nth(1)
  await press(page, second, -120, 0)
  await page.mouse.up()
  await expect(second).toHaveAttribute("data-open", "end")
  await second.getByRole("button", { name: "Delete" }).click()
  await expect(list.getByRole("listitem")).toHaveCount(2)
})

test("swipe full: a long swipe archives, the pinned row stays, and Peek and Close work from code", async ({
  page,
}) => {
  await openBehaviors(page, "create-swipe-actions")
  const list = page.getByRole("list", { name: "Mailbox" })
  const row = (text: string) =>
    list.getByRole("listitem").filter({ hasText: text })
  await row("Flight to Lisbon").focus()
  await page.keyboard.press("ArrowRight")
  await expect(row("Flight to Lisbon")).toHaveAttribute("data-open", "start")
  await page.keyboard.press("Escape")
  await expect(row("Flight to Lisbon")).not.toHaveAttribute("data-open")
  await press(page, row("Welcome to Acme"), -120, 0)
  await page.mouse.up()
  await expect(row("Welcome to Acme")).not.toHaveAttribute("data-open")
  await press(page, row("Weekly digest"), -200, 0)
  await page.mouse.up()
  await expect(lastLog(example(page, "swipe-full"))).toHaveText(
    "Archived: Weekly digest"
  )
  await expect(list.getByRole("listitem")).toHaveCount(2)
  await page
    .locator('[data-slot="mailbox-action"]', { hasText: "Peek" })
    .click()
  await expect(row("Flight to Lisbon")).toHaveAttribute("data-open", "end")
  await page
    .locator('[data-slot="mailbox-action"]', { hasText: "Close" })
    .click()
  await expect(row("Flight to Lisbon")).not.toHaveAttribute("data-open")
})

test("swipe dismiss: past a third of the width it shows it will dismiss, and letting go dismisses", async ({
  page,
}) => {
  await openBehaviors(page, "create-swipe-actions")
  const demo = page.locator('[data-example="behaviors/swipe-dismiss"]')
  const list = demo.getByRole("list", { name: "Notifications" })
  const toast = list.getByRole("listitem").filter({ hasText: "Event created" })
  await toast.scrollIntoViewIfNeeded()
  const box = (await toast.boundingBox())!
  const y = box.y + box.height / 2
  const start = box.x + box.width / 2
  await page.mouse.move(start, y)
  await page.mouse.down()
  await page.mouse.move(start + 60, y, { steps: 8 })
  await expect(toast.getByText("Dismiss", { exact: true })).toBeVisible()
  await page.mouse.move(start + 120, y, { steps: 8 })
  await expect(toast.getByText("Release to dismiss")).toBeVisible()
  await page.mouse.move(start + 60, y, { steps: 8 })
  await expect(toast.getByText("Dismiss", { exact: true })).toBeVisible()
  await page.mouse.up()
  await expect(list.getByRole("listitem")).toHaveCount(3)
  // 120 pixels is under half of the 288-pixel toast, and past its threshold.
  await page.mouse.move(start, y)
  await page.mouse.down()
  await page.mouse.move(start + 120, y, { steps: 8 })
  await page.mouse.up()
  await expect(list.getByRole("listitem")).toHaveCount(2)
  await list.getByRole("button", { name: "Dismiss Invite sent" }).click()
  await expect(list.getByRole("listitem")).toHaveCount(1)
  await page.getByRole("button", { name: "Show All" }).click()
  await expect(list.getByRole("listitem")).toHaveCount(3)
})
