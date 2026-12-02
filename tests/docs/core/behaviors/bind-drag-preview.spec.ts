import { expect, type Locator, type Page } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

// Drags from the middle of one element to a point relative to another.
async function drag(
  page: Page,
  from: Locator,
  to: Locator,
  offset = { x: 0.5, y: 0.5 }
) {
  await from.scrollIntoViewIfNeeded()
  const a = (await from.boundingBox())!
  const b = (await to.boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width * offset.x, b.y + b.height * offset.y, {
    steps: 12,
  })
}

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "bind-drag-preview")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("drag preview: a copy follows the pointer, and letting go over the note adds the tag", async ({
  page,
}) => {
  await openBehaviors(page, "bind-drag-preview")
  const note = page.getByLabel("Note")
  await drag(page, page.getByRole("button", { name: "Design" }), note)
  await expect(page.locator("[data-drag-preview]")).toHaveText("Design")
  await expect(note).toHaveAttribute("data-over", "")
  await page.mouse.up()
  await expect(page.locator("[data-drag-preview]")).toHaveCount(0)
  await expect(note.locator('[data-slot="badge"]')).toHaveText(["Design"])
  await page.getByRole("button", { name: "Urgent" }).focus()
  await page.keyboard.press("Enter")
  await expect(note.locator('[data-slot="badge"]')).toHaveText([
    "Design",
    "Urgent",
  ])
})

test("reorder preview: holding a drag near the bottom edge scrolls the queue", async ({
  page,
}) => {
  await openBehaviors(page, "bind-drag-preview")
  const queue = page.getByRole("listbox", { name: "Queue" })
  await queue.scrollIntoViewIfNeeded()
  const box = (await queue.boundingBox())!
  const first = (await queue
    .getByRole("option", { name: "Track 01" })
    .boundingBox())!
  await page.mouse.move(first.x + 20, first.y + 10)
  await page.mouse.down()
  await page.mouse.move(box.x + 40, box.y + box.height - 6, { steps: 10 })
  await expect
    .poll(() => queue.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(100)
  await page.mouse.up()
  await expect(queue.getByRole("option").first()).not.toHaveText("Track 01")
})
