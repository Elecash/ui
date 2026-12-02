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

const example = (page: Page, name: string) =>
  page.locator(`[data-example="behaviors/${name}"]`)

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "bind-hold")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("hold confirm: letting go early keeps the project, and a held press deletes it without clicking Restore", async ({
  page,
}) => {
  await openBehaviors(page, "bind-hold")
  const example = page.locator('[data-example="behaviors/hold-confirm"]')
  const remove = example.getByRole("button", { name: "Delete Project" })
  await expect(remove).toHaveAccessibleDescription("Press and hold to delete")
  await press(page, remove, 0, 0)
  await expect(remove).toHaveAttribute("data-holding", "")
  await page.mouse.up()
  await expect(
    page.getByText("Released before it filled", { exact: true })
  ).toBeVisible()
  await press(page, remove, 0, 0)
  await expect(example.getByText("Launch site deleted.")).toBeVisible()
  await page.mouse.up()
  await expect(example.getByText("Launch site deleted.")).toBeVisible()
  await example.getByRole("button", { name: "Restore" }).click()
  await remove.focus()
  await page.keyboard.down("Space")
  await expect(example.getByText("Launch site deleted.")).toBeVisible()
  await page.keyboard.up("Space")
})

test("hold repeat: a click steps once, and holding keeps stepping until it's released", async ({
  page,
}) => {
  await openBehaviors(page, "bind-hold")
  const zoom = example(page, "hold-repeat").getByRole("status")
  const zoomIn = example(page, "hold-repeat").getByRole("button", {
    name: "Zoom In",
  })
  const level = async () => parseInt((await zoom.textContent())!)
  await zoomIn.click()
  await expect(zoom).toHaveText("105%")
  await zoomIn.hover()
  await page.mouse.down()
  await expect(zoom).toHaveText("110%")
  await expect.poll(level).toBeGreaterThanOrEqual(150)
  await page.mouse.up()
  const released = await level()
  await page.waitForTimeout(300)
  expect(await level()).toBe(released)
})

test("hold repeat: sliding off the button pauses the repeats, and coming back goes on", async ({
  page,
}) => {
  await openBehaviors(page, "bind-hold")
  const zoom = example(page, "hold-repeat").getByRole("status")
  const zoomIn = example(page, "hold-repeat").getByRole("button", {
    name: "Zoom In",
  })
  const level = async () => parseInt((await zoom.textContent())!)
  await zoomIn.hover()
  await page.mouse.down()
  await expect.poll(level).toBeGreaterThanOrEqual(120)
  const box = (await zoomIn.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + 80)
  await page.waitForTimeout(100)
  const paused = await level()
  await page.waitForTimeout(300)
  expect(await level()).toBe(paused)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await expect.poll(level).toBeGreaterThan(paused)
  await page.mouse.up()
})

test("hold repeat: Space steps once per press, and holding it keeps stepping", async ({
  page,
}) => {
  await openBehaviors(page, "bind-hold")
  const zoom = example(page, "hold-repeat").getByRole("status")
  const zoomOut = example(page, "hold-repeat").getByRole("button", {
    name: "Zoom Out",
  })
  const level = async () => parseInt((await zoom.textContent())!)
  await zoomOut.focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("Enter")
  await expect(zoom).toHaveText("90%")
  await page.keyboard.down("Space")
  await expect.poll(level).toBeLessThanOrEqual(60)
  await page.keyboard.up("Space")
})
