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
  const { errors } = await openBehaviors(page, "create-viewport")
  await expect(page.locator("[data-example]")).toHaveCount(8)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("viewport: a drag on the empty board pans, + zooms, and reset goes back", async ({
  page,
}) => {
  await openBehaviors(page, "create-viewport")
  const board = page.getByLabel("Board", { exact: true })
  await board.scrollIntoViewIfNeeded()
  const world = board.locator('[data-slot="board-world"]')
  const box = (await board.boundingBox())!
  await page.mouse.move(box.x + box.width - 20, box.y + 16)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 60, box.y + 36, { steps: 8 })
  await page.mouse.up()
  await expect(world).toHaveAttribute(
    "style",
    /translate\(-40px, ?20px\) scale\(1\)/
  )
  await board.focus()
  await page.keyboard.press("0")
  await page.keyboard.press("+")
  await expect(world).toHaveAttribute("style", /scale\(1\.25\)/)
  await board.getByRole("button", { name: "Reset View" }).click()
  await expect(world).toHaveAttribute(
    "style",
    /translate\(0px, ?0px\) scale\(1\)/
  )
})

test("viewport fit: Fit shows every sight, zoom stays in bounds, the arrows pan, and focus reveals", async ({
  page,
}) => {
  await openBehaviors(page, "create-viewport")
  const frame = page.getByLabel("Sights", { exact: true })
  await frame.scrollIntoViewIfNeeded()
  const world = frame.locator('[data-slot="map-world"]')
  const zoom = page.locator('[data-slot="map-zoom"]')
  const action = (name: string) =>
    page.locator('[data-slot="map-action"]', { hasText: name })
  await expect(zoom).toHaveAttribute("data-zoom", "100%")
  await action("Fit").click()
  const zoomed = Number(
    (await zoom.getAttribute("data-zoom"))!.replace("%", "")
  )
  expect(zoomed).toBeLessThan(100)
  expect(zoomed).toBeGreaterThanOrEqual(25)
  const box = (await frame.boundingBox())!
  for (const sight of await frame.locator('[data-slot="map-sight"]').all()) {
    const at = (await sight.boundingBox())!
    expect(at.x).toBeGreaterThanOrEqual(box.x)
    expect(at.x + at.width).toBeLessThanOrEqual(box.x + box.width + 1)
  }
  for (let i = 0; i < 6; i++) {
    await page
      .locator('[data-slot="map-action"][aria-label="Zoom out"]')
      .click()
  }
  await expect(zoom).toHaveAttribute("data-zoom", "25%")
  await action("100%").click()
  await expect(zoom).toHaveAttribute("data-zoom", "100%")
  await expect(world).toHaveAttribute("style", /scale\(1\)/)
  const before = await world.getAttribute("style")
  await page.getByRole("button", { name: "Pan right" }).click()
  await expect(world).not.toHaveAttribute("style", before!)
  // Harbor sits far off to the bottom right; focusing it brings it in.
  await page.getByRole("button", { name: "Museum" }).focus()
  const harbor = page.getByRole("button", { name: "Harbor" })
  await harbor.focus()
  const frameBox = (await frame.boundingBox())!
  const harborBox = (await harbor.boundingBox())!
  expect(harborBox.y + harborBox.height).toBeLessThanOrEqual(
    frameBox.y + frameBox.height
  )
  expect(harborBox.x + harborBox.width).toBeLessThanOrEqual(
    frameBox.x + frameBox.width
  )
  await frame.focus()
  await page.keyboard.press("+")
  await expect(
    page
      .locator("[data-ui-sdk-announcer]")
      .filter({ hasText: "Map at 125 percent" })
  ).toHaveCount(1)
})

test("viewport pan: a click on empty canvas clears the selection, a pan keeps it, and Space pans from a step", async ({
  page,
}) => {
  await openBehaviors(page, "create-viewport")
  const frame = page.getByLabel("Signup flow", { exact: true })
  await frame.scrollIntoViewIfNeeded()
  const world = frame.locator('[data-slot="journey-world"]')
  const check = frame.getByRole("button", { name: "Check email" })
  const form = frame.getByRole("button", { name: "Form sent" })
  const box = (await frame.boundingBox())!
  const empty = { x: box.x + 10, y: box.y + 150 }
  await check.click()
  await expect(check).toHaveAttribute("aria-pressed", "true")
  await page.mouse.click(empty.x, empty.y)
  await expect(check).toHaveAttribute("aria-pressed", "false")
  await check.click()
  await page.mouse.move(empty.x, empty.y)
  await page.mouse.down()
  await page.mouse.move(empty.x + 40, empty.y - 20, { steps: 8 })
  await page.mouse.up()
  await expect(world).toHaveAttribute(
    "style",
    /translate\(40px, ?-20px\) scale\(1\)/
  )
  await expect(check).toHaveAttribute("aria-pressed", "true")
  await frame.focus()
  await page.keyboard.down("Space")
  await expect(frame).toHaveAttribute("data-panning", "")
  const step = (await form.boundingBox())!
  await page.mouse.move(step.x + 10, step.y + 10)
  await page.mouse.down()
  await page.mouse.move(step.x + 40, step.y + 30, { steps: 8 })
  await page.mouse.up()
  await page.keyboard.up("Space")
  await expect(frame).not.toHaveAttribute("data-panning")
  await expect(world).toHaveAttribute(
    "style",
    /translate\(70px, ?0px\) scale\(1\)/
  )
  await expect(form).toHaveAttribute("aria-pressed", "false")
})

test("viewport pan: Fit keeps every step clear of the toolbar", async ({
  page,
}) => {
  await openBehaviors(page, "create-viewport")
  const frame = page.getByLabel("Signup flow", { exact: true })
  await frame.scrollIntoViewIfNeeded()
  await page.locator('[data-slot="journey-action"]', { hasText: "Fit" }).click()
  const toolbar = (await page
    .locator('[data-slot="journey-toolbar"]')
    .boundingBox())!
  for (const step of await frame.locator('[data-slot="journey-step"]').all()) {
    const box = (await step.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(toolbar.y)
  }
})

test("viewport points: a double-click drops a dot under the pointer at any zoom, and the page keeps the viewport", async ({
  page,
}) => {
  await openBehaviors(page, "create-viewport")
  const frame = page.getByLabel("Dots", { exact: true })
  await frame.scrollIntoViewIfNeeded()
  const label = page.locator('[data-slot="dots-label"]')
  const box = (await frame.boundingBox())!
  await page.mouse.dblclick(Math.round(box.x) + 40, Math.round(box.y) + 50)
  await expect(label).toHaveAttribute("data-at", "40, 50")
  await frame.focus()
  await page.keyboard.press("+")
  await expect(lastLog(frame)).toHaveText("Moved by zoom-key, zoom 125%")
  // Zoomed at the center, the canvas point under (40, 50) moved; the dot dropped there is where the pointer is.
  await page.mouse.dblclick(box.x + 200, box.y + 100)
  const at = await label.getAttribute("data-at")
  const [x, y] = at!.split(", ").map(Number)
  const center = { x: box.width / 2, y: box.height / 2 }
  expect(x).toBeCloseTo(center.x + (200 - center.x) / 1.25, -0.5)
  expect(y).toBeCloseTo(center.y + (100 - center.y) / 1.25, -0.5)
  // The label sits at the newest dot on screen, whatever the zoom.
  const labelBox = (await label.boundingBox())!
  expect(labelBox.x - box.x).toBeGreaterThan(200)
  expect(
    Math.abs(labelBox.y + labelBox.height / 2 - (box.y + 100))
  ).toBeLessThan(3)
  await expect(page.locator('[data-slot="dots-view"]')).toHaveAttribute(
    "data-view",
    /^\d+, \d+ to \d+, \d+$/
  )
  const from = { x: box.x + box.width - 20, y: box.y + 20 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x - 30, from.y, { steps: 5 })
  await page.mouse.up()
  await expect(lastLog(frame)).toHaveText("Moved by drag, zoom 125%")
})
