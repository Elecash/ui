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
  const { errors } = await openBehaviors(page, "create-spans")
  await expect(page.locator("[data-example]")).toHaveCount(6)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("spans: dragging a booking moves it by half hours, and a drag on empty space books", async ({
  page,
}) => {
  await openBehaviors(page, "create-spans")
  const atlas = page.getByRole("group", { name: "Atlas" }).first()
  const standup = atlas.getByLabel(/^Standup, /)
  const width = (await atlas.boundingBox())!.width
  await press(page, standup, width / 8, 0, { x: 0.3, y: 0.5 })
  await page.mouse.up()
  await expect(atlas.getByLabel("Standup, Atlas, 10:30 to 12:00")).toBeVisible()
  const birch = page.getByRole("group", { name: "Birch" })
  await press(page, birch, width / 8, 0, { x: 0.05, y: 0.5 })
  await page.mouse.up()
  await expect(birch.getByLabel(/^New, Birch, 9:/)).toBeVisible()
})

test("spans week: overlaps share a day, a click books an hour, and drags move, resize within limits and scroll", async ({
  page,
}) => {
  await openBehaviors(page, "create-spans")
  const demo = page.locator('[data-example="behaviors/spans-week"]')
  const day = (name: string) => demo.getByRole("group", { name, exact: true })
  const gym = page.getByLabel(/^Gym, /)
  await gym.scrollIntoViewIfNeeded()
  await expect.poll(() => gym.evaluate((el) => el.style.width)).toBe("50%")
  const tue = (await day("Tue").boundingBox())!
  await page.mouse.move(tue.x + 10, tue.y + 30)
  await page.mouse.move(tue.x + 12, tue.y + 31)
  await expect(lastLog(example(page, "spans-week"))).toHaveText(
    "Pointer at Tue 8:30"
  )
  const wed = (await day("Wed").boundingBox())!
  await page.mouse.click(wed.x + wed.width / 2, wed.y + 15)
  await expect(page.getByLabel("New, Wed 8:00 to 9:00")).toBeVisible()
  await press(page, gym, 0, 60)
  await page.mouse.up()
  await expect(page.getByLabel("Gym, Mon 10:00 to 11:00")).toBeVisible()
  await page.keyboard.press("ArrowRight")
  await expect(page.getByLabel("Gym, Tue 10:00 to 11:00")).toBeVisible()
  const call = page.getByLabel(/^Call, /)
  await press(page, call.locator('[data-span-edge="end"]'), 0, 120)
  await page.mouse.up()
  await expect(page.getByLabel("Call, Mon 9:30 to 12:30")).toBeVisible()
  await expect
    .poll(() =>
      day("Mon").evaluate(
        (el) => el.closest('[data-slot="spans-week-frame"]')!.scrollTop
      )
    )
    .toBeGreaterThan(0)
})

test("spans edit: the buttons change Standup, noon is checked first, and a blur puts a drag back", async ({
  page,
}) => {
  await openBehaviors(page, "create-spans")
  const log = lastLog(example(page, "spans-edit"))
  await page.locator('[data-slot="room-action"]', { hasText: "Later" }).click()
  await expect(log).toContainText("Standup 10:00–11:30")
  await page.locator('[data-slot="room-action"]', { hasText: "Longer" }).click()
  await expect(log).toContainText("Standup 10:00–12:00")
  await page
    .locator('[data-slot="room-action"]', { hasText: "Book Noon" })
    .click()
  await expect(log).toContainText("Lunch 12:00–13:00")
  await page
    .locator('[data-slot="room-action"]', { hasText: "Book Noon" })
    .click()
  await expect(log).toHaveText("Noon is taken")
  const atlas = page.getByRole("group", { name: "Atlas" }).last()
  const width = (await atlas.boundingBox())!.width
  const board = atlas.getByLabel(/^Board meeting, /)
  await press(page, board, width / 8, 0)
  await expect(board).not.toHaveAttribute("data-dragging")
  await page.mouse.up()
  const standup = atlas.getByLabel(/^Standup, /)
  await press(page, standup, width / 8, 0)
  await expect(standup).toHaveAttribute("data-dragging", "")
  await page.evaluate(() => window.dispatchEvent(new Event("blur")))
  await page.mouse.up()
  await expect(atlas.getByLabel("Standup, 10:00 to 12:00")).toBeVisible()
  await page.locator('[data-slot="room-action"]', { hasText: "Delete" }).click()
  await expect(page.locator("[data-ui-sdk-announcer='']")).toHaveText(
    "Standup is cancelled."
  )
  await expect(log).not.toContainText("Standup")
})
