import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-tree-reorder")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("tree reorder: Right takes a page in a level, and Escape puts it back", async ({
  page,
}) => {
  await openBehaviors(page, "create-tree-reorder")
  const tree = page.getByRole("tree", { name: "Pages" })
  const changelog = tree.getByRole("treeitem", { name: "Changelog" })
  await changelog.focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowRight")
  await expect(changelog).toHaveAttribute("aria-level", "2")
  await page.keyboard.press("Escape")
  await expect(changelog).toHaveAttribute("aria-level", "1")
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Space")
  await expect(tree.getByRole("treeitem")).toHaveText([
    "Guides",
    "Install",
    "Forms",
    "Reference",
    "Changelog",
    "Hooks",
  ])
  await expect(changelog).toHaveAttribute("aria-level", "2")
})

test("tree limits: two levels at most, the Inbox stays, and the arrows indent and outdent", async ({
  page,
}) => {
  await openBehaviors(page, "create-tree-reorder")
  const demo = page.locator('[data-example="behaviors/tree-reorder-limits"]')
  const tree = demo.getByRole("tree", { name: "Folders" })
  const level = (name: string) =>
    tree.getByRole("treeitem").filter({ hasText: name })
  // Personal holds Travel, which would go a third level deep.
  await demo.getByRole("button", { name: "Indent Personal" }).click()
  await expect(level("Personal")).toHaveAttribute("aria-level", "1")
  await demo.getByRole("button", { name: "Outdent Travel" }).click()
  await expect(level("Travel")).toHaveAttribute("aria-level", "1")
  await demo.getByRole("button", { name: "Indent Personal" }).click()
  await expect(level("Personal")).toHaveAttribute("aria-level", "2")
  await demo.getByRole("button", { name: "Outdent Personal" }).click()
  await expect(level("Personal")).toHaveAttribute("aria-level", "1")
  await level("Reports").focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Space")
  await expect(level("Reports")).toHaveAttribute("aria-level", "2")
  await level("Inbox").focus()
  await page.keyboard.press("Space")
  await expect(tree.locator("[data-moving]")).toHaveCount(0)
  await expect(
    page.locator("[data-ui-sdk-announcer='assertive']")
  ).not.toContainText("Picked up Inbox")
})
