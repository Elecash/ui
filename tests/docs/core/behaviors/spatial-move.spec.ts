import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "spatial-move")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("spatial focus: arrows go to the nearest note that way", async ({
  page,
}) => {
  await openBehaviors(page, "spatial-move")
  const board = page.getByRole("group", { name: "Notes" })
  await board.getByRole("button", { name: "Call Hollis" }).focus()
  await page.keyboard.press("ArrowDown")
  await expect(board.getByRole("button", { name: "Review" })).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(board.getByRole("button", { name: "Lunch" })).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(board.getByRole("button", { name: "Gym" })).toBeFocused()
  await page.keyboard.press("ArrowUp")
  await expect(board.getByRole("button", { name: "Ship docs" })).toBeFocused()
})

test("nearest in a direction: the map keeps focus while the arrows and buttons choose a city", async ({
  page,
}) => {
  await openBehaviors(page, "spatial-move")
  const demo = page.locator('[data-example="behaviors/nearest-city"]')
  const map = demo.getByRole("img", { name: /^Map/ })
  await expect(map).toHaveAccessibleName("Map, Paris chosen")
  await map.focus()
  await page.keyboard.press("ArrowUp")
  await expect(map).toHaveAccessibleName("Map, London chosen")
  await page.keyboard.press("ArrowRight")
  await expect(map).toHaveAccessibleName("Map, Berlin chosen")
  await expect(map).toBeFocused()
  await demo.getByRole("button", { name: "South" }).click()
  await expect(map).toHaveAccessibleName("Map, Vienna chosen")
  await demo.getByRole("button", { name: "West" }).click()
  await expect(map).toHaveAccessibleName("Map, Paris chosen")
})
