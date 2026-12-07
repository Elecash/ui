import type { Page } from "@playwright/test"
import { expect, test } from "../fixtures"
import { menuArrowFixture } from "../fixtures/menu-arrow"

// A menu with an Arrow part, which points at its trigger.

const trigger = (page: Page) =>
  page.getByRole("button", { name: menuArrowFixture.trigger })
const menu = (page: Page) => page.getByRole("menu")
const arrow = (page: Page) => page.locator('[data-slot="menu-arrow"]')

const center = (box: { x: number; width: number }) => box.x + box.width / 2

test("the arrow points at the middle of the trigger", async ({
  page,
  open,
}) => {
  await open("menu-arrow")
  await trigger(page).click()
  await expect(menu(page)).toBeVisible()
  await expect(arrow(page)).toHaveAttribute("data-side", "bottom")
  const pointer = (await arrow(page).boundingBox())!
  const anchor = (await trigger(page).boundingBox())!
  expect(Math.abs(center(pointer) - center(anchor))).toBeLessThanOrEqual(1)
})

test("the arrow sits on the edge that faces the trigger", async ({
  page,
  open,
}) => {
  await open("menu-arrow")
  await trigger(page).click()
  const pointer = (await arrow(page).boundingBox())!
  const content = (await menu(page).boundingBox())!
  const anchor = (await trigger(page).boundingBox())!
  expect(pointer.y).toBeLessThan(content.y)
  expect(pointer.y).toBeGreaterThanOrEqual(anchor.y + anchor.height - 1)
})

test("the arrow follows the menu to the side it opens on", async ({
  page,
  open,
}) => {
  await open("menu-arrow", { side: "top" })
  await page.evaluate(() => (document.body.style.paddingTop = "200px"))
  await trigger(page).click()
  await expect(menu(page)).toHaveAttribute("data-side", "top")
  await expect(arrow(page)).toHaveAttribute("data-side", "top")
  const pointer = (await arrow(page).boundingBox())!
  const content = (await menu(page).boundingBox())!
  expect(pointer.y + pointer.height).toBeGreaterThan(content.y + content.height)
})

test("screen readers skip the arrow, and arrow keys still move through the items", async ({
  page,
  open,
}) => {
  await open("menu-arrow")
  await trigger(page).focus()
  await page.keyboard.press("Enter")
  await expect(arrow(page)).toHaveAttribute("aria-hidden", "true")
  const [first, second] = menuArrowFixture.items
  await expect(page.getByRole("menuitem", { name: first })).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await expect(page.getByRole("menuitem", { name: second })).toBeFocused()
})

test("a menu shown as a sheet renders no arrow", async ({ page, open }) => {
  await open("menu-arrow", { presentation: "sheet" })
  await trigger(page).click()
  await expect(menu(page)).toHaveAttribute("data-presentation", "sheet")
  await expect(menu(page).getByRole("menuitem").first()).toBeVisible()
  await expect(arrow(page)).toBeHidden()
})
