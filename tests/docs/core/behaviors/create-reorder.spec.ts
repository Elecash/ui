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
  const { errors } = await openBehaviors(page, "create-reorder")
  await expect(page.locator("[data-example]")).toHaveCount(9)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("reorder: Space, an arrow and Space move an item, and a drag does too", async ({
  page,
}) => {
  await openBehaviors(page, "create-reorder")
  const list = page.getByRole("listbox", { name: "Favorite seasons" })
  await list.getByRole("option", { name: "Spring" }).focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Space")
  await expect(list.getByRole("option")).toHaveText([
    "1Summer",
    "2Spring",
    "3Autumn",
    "4Winter",
  ])
  await drag(
    page,
    list.getByRole("option", { name: "Winter" }),
    list.getByRole("option", { name: "Summer" }),
    {
      x: 0.5,
      y: 0.2,
    }
  )
  await page.mouse.up()
  await expect(list.getByRole("option")).toHaveText([
    "1Winter",
    "2Summer",
    "3Spring",
    "4Autumn",
  ])
})

test("reorder grid: Down moves a photo a row, and the order follows", async ({
  page,
}) => {
  await openBehaviors(page, "create-reorder")
  const album = page.getByRole("listbox", { name: "Album" })
  await album.getByRole("option", { name: "Dawn" }).focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Space")
  await expect(album.getByRole("option")).toHaveText([
    "Dune",
    "Fern",
    "Fjord",
    "Glacier",
    "Dawn",
    "Harbor",
    "Mesa",
    "Reef",
  ])
})

test("reorder group: ticked tasks move together as one block", async ({
  page,
}) => {
  await openBehaviors(page, "create-reorder")
  const list = page.getByRole("list", { name: "Backlog" })
  await page.getByRole("checkbox", { name: "Select Search" }).click()
  await page.getByRole("checkbox", { name: "Select Exports" }).click()
  await list.getByRole("listitem").filter({ hasText: "Exports" }).focus()
  await page.keyboard.press("Space")
  await expect(list.locator("[data-moving]")).toHaveCount(2)
  await page.keyboard.press("End")
  await page.keyboard.press("Space")
  await expect(list.getByRole("listitem")).toHaveText([
    "Login page",
    "Dark mode",
    "Billing",
    "Onboarding",
    "Search",
    "Exports",
  ])
})

test("reorder from code: move to top, and the toolbar's pick up, move, drop and cancel", async ({
  page,
}) => {
  await openBehaviors(page, "create-reorder")
  const list = page.getByRole("listbox", { name: "Recipe" })
  const steps = list.getByRole("option")
  await page.getByRole("button", { name: "Move Serve to top" }).click()
  await expect(steps.first()).toContainText("Serve")
  await steps.filter({ hasText: "Drain" }).focus()
  await page.getByRole("button", { name: "Pick Up" }).click()
  await page.getByRole("button", { name: "Move up" }).click()
  await page.getByRole("button", { name: "Move up" }).click()
  await page.getByRole("button", { name: "Drop" }).click()
  await expect(steps.nth(2)).toContainText("Drain")
  await steps.filter({ hasText: "Serve" }).focus()
  await page.getByRole("button", { name: "Pick Up" }).click()
  await page.getByRole("button", { name: "Move down" }).click()
  await page.getByRole("button", { name: "Cancel" }).click()
  await expect(steps.first()).toContainText("Serve")
})

test("reorder messages: the pinned track stays, and steps are read as track numbers", async ({
  page,
}) => {
  await openBehaviors(page, "create-reorder")
  const list = page.getByRole("listbox", { name: "Tracks" })
  const announcer = page.locator("[data-ui-sdk-announcer='assertive']")
  await list.getByRole("option", { name: /^Intro/ }).focus()
  await page.keyboard.press("Space")
  await expect(list.locator("[data-grabbed]")).toHaveCount(0)
  await list.getByRole("option", { name: /^Ember/ }).focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("Home")
  await expect(announcer).toHaveText("Ember, track 1.")
  await page.keyboard.press("Space")
  await expect(announcer).toHaveText("Dropped Ember at position 1 of 4.")
  await expect(list.getByRole("option").first()).toContainText("Ember")
})
