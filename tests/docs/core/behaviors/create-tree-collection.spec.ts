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
  const { errors } = await openBehaviors(page, "create-tree-collection")
  await expect(page.locator("[data-example]")).toHaveCount(7)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("outline: each section shows its level, its place and its parent", async ({
  page,
}) => {
  await openBehaviors(page, "create-tree-collection")
  await expect(page.locator('[data-section="hello"]')).toContainText(
    "Level 2, 2 of 2 in Basics"
  )
  await expect(page.locator('[data-section="extras"]')).toContainText(
    "▸ Extras"
  )
  await expect(page.locator('[data-section="extras"]')).toContainText(
    "Level 1, 3 of 3"
  )
  await expect(page.getByText("6 sections, no appendix yet")).toBeVisible()
})

test("expand: folders open and close, count their files, and the path follows the pick", async ({
  page,
}) => {
  await openBehaviors(page, "create-tree-collection")
  const row = (name: string) =>
    page.locator('[data-slot="file-list-row"]', { hasText: name })
  await expect(row("lib")).toHaveAttribute("aria-expanded", "false")
  await expect(row("date.ts")).toHaveCount(0)
  await expect(row("src")).toContainText("3 files")
  await row("lib").click()
  await row("date.ts").click()
  await expect(lastLog(row("date.ts"))).toHaveText("src / lib / date.ts")
  await row("src").click()
  await expect(row("date.ts")).toHaveCount(0)
  await page.getByRole("button", { name: "Expand All" }).click()
  await expect(row("intro.md")).toBeVisible()
  await expect(row("date.ts")).toBeVisible()
})

test("paths: lines become folders first, and a trailing slash is an empty folder", async ({
  page,
}) => {
  await openBehaviors(page, "create-tree-collection")
  const tree = page.locator("[data-tree]")
  const rows = tree.locator('[data-slot="tree-behavior-row"]')
  await expect(rows).toHaveText([
    "src",
    "lib",
    "util.ts",
    "index.ts",
    "assets",
    "README.md",
  ])
  await expect(
    rows.filter({ has: page.locator("svg.lucide-folder") })
  ).toHaveText(["src", "lib", "assets"])
  await page.getByLabel("Paths").fill("b.txt\na/c.txt")
  await expect(rows).toHaveText(["a", "c.txt", "b.txt"])
})

test("flat rows: open sections show their rows, links have addresses, and the retired page is disabled", async ({
  page,
}) => {
  await openBehaviors(page, "create-tree-collection")
  const demo = page.locator('[data-example="behaviors/tree-flat"]')
  await expect(demo.getByRole("link", { name: /^Install/ })).toHaveAttribute(
    "href",
    "#install"
  )
  await expect(demo.getByText(/^Old setup/)).toHaveAttribute(
    "aria-disabled",
    "true"
  )
  await expect(demo.getByRole("link", { name: /^Theming/ })).toHaveCount(0)
  await demo.getByRole("button", { name: /^Guides/ }).click()
  await expect(demo.getByRole("link", { name: /^Theming/ })).toContainText(
    "row 5, in guides"
  )
})

test("the link to rows that aren't rendered lands on its heading", async ({
  page,
}) => {
  await openBehaviors(page, "create-tree-collection")
  await page.getByRole("link", { name: "rows that aren't rendered" }).click()
  await expect(page).toHaveURL(
    /\/docs\/core\/behaviors\/create-grid-focus#move-to-rows-that-arent-rendered$/
  )
  await expect(
    page.locator('[id="move-to-rows-that-arent-rendered"]')
  ).toHaveCount(1)
})
