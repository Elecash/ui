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
  const { errors } = await openBehaviors(page, "create-resize")
  await expect(page.locator("[data-example]")).toHaveCount(7)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("resize: a corner drag resizes the box, and Escape puts it back", async ({
  page,
}) => {
  await openBehaviors(page, "create-resize")
  const frame = page.getByLabel("Frame")
  const corner = frame.locator('[data-slot="frame-handle"]').nth(4)
  await press(page, corner, 40, 20)
  await page.keyboard.press("Escape")
  await page.mouse.up()
  await expect(frame).toHaveCSS("width", "136px")
  await press(page, corner, 40, 20)
  await page.mouse.up()
  await expect(lastLog(example(page, "resize"))).toHaveText(
    "176 × 116 at 68, 40 (drag)"
  )
})

test("resize draw: a drag on empty space draws a mark, and the button adds one", async ({
  page,
}) => {
  await openBehaviors(page, "create-resize")
  const draw = example(page, "resize-draw")
  const stage = draw.getByRole("group", { name: "Photo" })
  const marks = draw.locator('[data-slot="marks-mark"]')
  await stage.scrollIntoViewIfNeeded()
  const box = (await stage.boundingBox())!
  await page.mouse.move(box.x + 150, box.y + 100)
  await page.mouse.down()
  await page.mouse.move(box.x + 220, box.y + 150, { steps: 10 })
  await expect(draw.locator('[data-slot="marks-drawing"]')).toBeVisible()
  await page.mouse.up()
  await expect(lastLog(draw)).toHaveText("Mark 2 drawn, 70 × 50")
  await expect(marks).toHaveCount(2)
  await draw.getByRole("button", { name: "Add Mark" }).click()
  await expect(marks).toHaveCount(3)
})

test("resize ratio: corners and edges keep 16:9 within the limits, and Shift with an arrow moves 16 pixels", async ({
  page,
}) => {
  await openBehaviors(page, "create-resize")
  const ratio = example(page, "resize-ratio")
  const log = lastLog(ratio)
  await press(page, ratio.getByLabel("Video", { exact: true }), -56, -27)
  await page.mouse.up()
  const corner = ratio.getByLabel("Resize bottom right")
  await press(page, corner, 64, 0)
  await page.mouse.up()
  await expect(log).toHaveText("224 × 126")
  await press(page, ratio.getByLabel("Resize right", { exact: true }), 200, 0)
  await page.mouse.up()
  await expect(log).toHaveText("256 × 144")
  await corner.focus()
  await page.keyboard.press("Shift+ArrowLeft")
  await expect(log).toHaveText("240 × 135")
  await page.getByLabel("Keep 16:9").uncheck()
  await corner.focus()
  await page.keyboard.press("Shift+ArrowUp")
  await expect(log).toHaveText("240 × 119")
})

test("resize windows: the size follows a zoomed drag, Notes is locked, and the buttons resize Mail", async ({
  page,
}) => {
  await openBehaviors(page, "create-resize")
  const mail = page.getByRole("group", { name: "Mail", exact: true })
  await press(page, mail.locator('[data-resize-handle="se"]'), 30, 15)
  await expect(mail.getByText("200 × 120")).toBeVisible()
  await expect(mail).toHaveAttribute("data-resizing", "se")
  await page.mouse.up()
  await expect(mail).not.toHaveAttribute("data-resizing")
  await expect(page.locator("[data-ui-sdk-announcer='assertive']")).toHaveText(
    "Mail is 200 by 120."
  )
  const notes = page.getByRole("group", { name: "Notes", exact: true })
  await press(page, notes.locator('[data-resize-handle="se"]'), 30, 15)
  await expect(notes).not.toHaveAttribute("data-resizing")
  await page.mouse.up()
  await page
    .locator('[data-slot="desktop-action"]', { hasText: "Grow" })
    .click()
  await expect(mail.getByText("240 × 160")).toBeVisible()
  await page
    .locator('[data-slot="desktop-action"]', { hasText: "Maximize" })
    .click()
  await expect(mail.getByText("360 × 220")).toBeVisible()
})
