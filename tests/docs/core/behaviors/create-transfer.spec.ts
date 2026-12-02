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
  const { errors } = await openBehaviors(page, "create-transfer")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("transfer: a drag moves an item to the other list, and Right does from the keyboard", async ({
  page,
}) => {
  await openBehaviors(page, "create-transfer")
  const closet = page.getByRole("listbox", { name: "Closet" })
  const bag = page.getByRole("listbox", { name: "Bag" })
  await drag(page, closet.getByRole("option", { name: "Boots" }), bag, {
    x: 0.5,
    y: 0.9,
  })
  await page.mouse.up()
  await expect(bag.getByRole("option")).toHaveText([
    "Passport",
    "Charger",
    "Boots",
  ])
  await closet.getByRole("option", { name: "Scarf" }).focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Space")
  await expect(bag.getByRole("option", { name: "Scarf" })).toBeVisible()
  await expect(closet.getByRole("option")).toHaveText(["Jacket"])
})

test("transfer board: a full column is skipped, the blocked card stays, and Done moves a card", async ({
  page,
}) => {
  await openBehaviors(page, "create-transfer")
  const column = (name: string) =>
    page.getByRole("listbox", { name, exact: true })
  await page.getByRole("button", { name: "Move Login to Done" }).click()
  await expect(column("Done").getByRole("option")).toHaveCount(2)
  await column("To do")
    .getByRole("option", { name: /^Search/ })
    .focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Space")
  await expect(column("Doing").getByRole("option")).toHaveCount(2)
  await expect(page.locator("[data-ui-sdk-announcer='assertive']")).toHaveText(
    "Search is in Doing now."
  )
  await column("To do")
    .getByRole("option", { name: /^Billing/ })
    .focus()
  await page.keyboard.press("Space")
  await expect(
    page.locator('[data-slot="board-card"][aria-selected="true"]')
  ).toHaveCount(0)
  await column("Done")
    .getByRole("option", { name: /^Login/ })
    .focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowLeft")
  await page.keyboard.press("Space")
  await expect(
    column("To do").getByRole("option", { name: /^Login/ })
  ).toBeVisible()
})
