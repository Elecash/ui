import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "bind-drag")
  await expect(page.locator("[data-example]")).toHaveCount(6)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("collapse: below the minimum the sidebar eases toward collapsing or the minimum, and lands on one", async ({
  page,
}) => {
  await openBehaviors(page, "bind-drag")
  const example = page.locator('[data-example="behaviors/bind-drag-collapse"]')
  const divider = example.getByRole("separator", { name: "Resize sidebar" })
  await divider.scrollIntoViewIfNeeded()
  const root = (await divider.locator("..").boundingBox())!
  const y = root.y + root.height / 2
  const press = async () => {
    const box = (await divider.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, y)
    await page.mouse.down()
  }
  await expect(divider).toHaveAttribute("aria-valuenow", "160")
  // At 120 pixels the sidebar is on its way back to 160, at 140; at 40 it's on its way to collapsing, at 20.
  await press()
  await page.mouse.move(root.x + 120, y, { steps: 6 })
  await expect(divider).toHaveAttribute("aria-valuenow", "140")
  await expect(example.getByText("Release to open at 160px")).toBeVisible()
  await page.mouse.move(root.x + 40, y, { steps: 6 })
  await expect(divider).toHaveAttribute("aria-valuenow", "20")
  await expect(example.getByText("Release to collapse")).toBeVisible()
  await page.mouse.up()
  await expect(divider).toHaveAttribute("aria-valuetext", "Collapsed")
  await press()
  await page.mouse.move(root.x + 50, y, { steps: 6 })
  await page.mouse.up()
  await expect(divider).toHaveAttribute("aria-valuenow", "0")
  await press()
  await page.mouse.move(root.x + 100, y, { steps: 6 })
  await page.mouse.up()
  await expect(divider).toHaveAttribute("aria-valuenow", "160")
  await divider.focus()
  await page.keyboard.press("Enter")
  await expect(divider).toHaveAttribute("aria-valuetext", "Collapsed")
  await page.keyboard.press("Enter")
  await expect(divider).toHaveAttribute("aria-valuenow", "160")
  await page.keyboard.press("ArrowRight")
  await expect(divider).toHaveAttribute("aria-valuenow", "176")
  await page.keyboard.press("ArrowLeft")
  await page.keyboard.press("ArrowLeft")
  await expect(divider).toHaveAttribute("aria-valuenow", "0")
})

test("pointer drags: the divider follows the pointer, commits on release, and Escape puts it back", async ({
  page,
}) => {
  await openBehaviors(page, "bind-drag")
  const divider = page.getByRole("separator", { name: "Resize panes" })
  await divider.scrollIntoViewIfNeeded()
  const root = (await divider.locator("..").boundingBox())!
  const box = (await divider.boundingBox())!
  await page.mouse.move(box.x + 2, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(root.x + root.width * 0.3, box.y + 20, { steps: 6 })
  await expect(divider).toHaveAttribute("aria-valuenow", "30")
  await page.keyboard.press("Escape")
  await page.mouse.up()
  await expect(divider).toHaveAttribute("aria-valuenow", "50")
  await page.mouse.move(box.x + 2, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(root.x + root.width * 0.7, box.y + 20, { steps: 6 })
  await page.mouse.up()
  await expect(divider).toHaveAttribute("aria-valuenow", "70")
  await divider.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(divider).toHaveAttribute("aria-valuenow", "65")
})

test("bind drag: the scrubber follows movement, and onStart refuses a locked drag", async ({
  page,
}) => {
  await openBehaviors(page, "bind-drag")
  const scrub = page.getByRole("slider", { name: "Opacity" })
  await scrub.scrollIntoViewIfNeeded()
  const box = (await scrub.boundingBox())!
  await page.mouse.move(box.x + 20, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 80, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect
    .poll(async () => Number(await scrub.getAttribute("aria-valuenow")))
    .toBeGreaterThan(50)
  const before = await scrub.getAttribute("aria-valuenow")
  await page.getByRole("checkbox", { name: "Locked" }).check()
  await page.mouse.move(box.x + 20, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 120, box.y + box.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect(scrub).toHaveAttribute("aria-valuenow", before!)
  await scrub.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(scrub).toHaveAttribute(
    "aria-valuenow",
    String(Number(before) - 1)
  )
})
