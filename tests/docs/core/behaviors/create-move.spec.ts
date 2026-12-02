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
  const { errors } = await openBehaviors(page, "create-move")
  await expect(page.locator("[data-example]")).toHaveCount(8)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("move: a drag commits once on drop, and Alt with an arrow nudges", async ({
  page,
}) => {
  await openBehaviors(page, "create-move")
  const lemon = example(page, "move").getByLabel("Lemon", { exact: true })
  await press(page, lemon, 40, -20)
  await expect(lemon).toHaveCSS("left", "108px")
  await page.mouse.up()
  await expect(lastLog(example(page, "move"))).toHaveText(
    "Lemon moved to 148, 76 (drag)"
  )
  await lemon.focus()
  await page.keyboard.press("Alt+ArrowDown")
  await expect(lastLog(example(page, "move"))).toHaveText(
    "Lemon moved to 148, 80 (move-key)"
  )
})

test("move snap: a widget lines up with another and shows a guide, and Alt places it freely", async ({
  page,
}) => {
  await openBehaviors(page, "create-move")
  const snap = example(page, "move-snap")
  const orders = snap.getByLabel("Orders", { exact: true })
  const guides = snap.locator('[data-slot="widgets-guide"]:not([hidden])')
  await press(page, orders, -20, -9)
  await expect(guides).toHaveCount(1)
  await page.mouse.up()
  await expect(guides).toHaveCount(0)
  await expect(lastLog(snap)).toHaveText("Orders moved to 148, 16 (drag)")
  await page.keyboard.down("Alt")
  await press(page, orders, 0, 5)
  await expect(guides).toHaveCount(0)
  await page.mouse.up()
  await page.keyboard.up("Alt")
  await expect(lastLog(snap)).toHaveText("Orders moved to 148, 21 (drag)")
})

test("move live: the small board follows a drag before the drop", async ({
  page,
}) => {
  await openBehaviors(page, "create-move")
  const live = example(page, "move-live")
  const lemon = live.getByLabel("Lemon", { exact: true })
  const twin = live.locator('[data-slot="stickers-mirror"] [data-key="Lemon"]')
  await press(page, lemon, 40, -20)
  await expect(twin).toHaveCSS("translate", "20px -10px")
  await page.mouse.up()
  await expect(twin).toHaveCSS("translate", "none")
  await expect(twin).toHaveCSS("left", "74px")
  await expect(lastLog(live)).toHaveText(/^Sent \d+ updates before the drop$/)
})

test("move group: selected notes move together, 20 pixels a nudge, and the pinned note stays", async ({
  page,
}) => {
  await openBehaviors(page, "create-move")
  const board = page.getByRole("listbox", { name: "Notes" })
  const plan = board.getByRole("option", { name: "Plan" })
  const draft = board.getByRole("option", { name: "Draft" })
  const ship = board.getByRole("option", { name: /Ship/ })
  await plan.scrollIntoViewIfNeeded()
  await plan.click()
  await page.keyboard.down("Shift")
  await draft.click()
  await ship.click({ force: true })
  await page.keyboard.up("Shift")
  await expect(draft).toHaveAttribute("aria-selected", "true")
  await press(page, draft, 40, 0)
  await page.mouse.up()
  await expect(lastLog(example(page, "move-group"))).toHaveText(
    "Draft moved to 140, 60"
  )
  await expect(plan).toHaveCSS("left", "60px")
  await expect(ship).toHaveCSS("left", "180px")
  await page.keyboard.press("Alt+ArrowDown")
  await expect(lastLog(example(page, "move-group"))).toHaveText(
    "Draft moved to 140, 80"
  )
  await expect(plan).toHaveCSS("top", "40px")
  await expect(page.locator("[data-ui-sdk-announcer='assertive']")).toHaveText(
    "Moved 2 notes."
  )
  await expect(ship).toHaveCSS("top", "120px")
})

test("move zoom: a drag follows the pointer at any zoom, and the buttons move from code", async ({
  page,
}) => {
  await openBehaviors(page, "create-move")
  await page.getByRole("button", { name: "50%", exact: true }).click()
  const canvas = page.getByRole("group", { name: "Canvas" })
  await press(page, canvas.getByLabel("Circle"), 40, 0)
  await page.mouse.up()
  const log = lastLog(example(page, "move-zoom"))
  await expect(log).toHaveText("Circle at 120, 40 · Square at 168, 88")
  await page
    .locator('[data-slot="canvas-action"]', { hasText: "Center" })
    .click()
  await expect(log).toHaveText("Circle at 112, 64 · Square at 168, 88")
  await page
    .locator('[data-slot="canvas-action"]', { hasText: "Nudge" })
    .click()
  await expect(log).toHaveText("Circle at 122, 64 · Square at 168, 88")
})
