import { expect, type Locator } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

// Whether the rows in view sit one after another, each below the last.
async function stacked(list: Locator) {
  const boxes = await list
    .getByRole("listitem")
    .evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect()).sort((a, b) => a.top - b.top)
    )
  return boxes.every((box, i) => i === 0 || box.top >= boxes[i - 1].bottom - 1)
}

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-virtualizer")
  await expect(page.locator("[data-example]")).toHaveCount(8)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("virtualizer: only the rows in view are in the page, and scrolling renders the next", async ({
  page,
}) => {
  await openBehaviors(page, "create-virtualizer")
  const list = page.getByRole("list", { name: "Ledger" })
  await list.scrollIntoViewIfNeeded()
  await expect(list.getByText("Entry 1", { exact: true })).toBeVisible()
  expect(await list.getByRole("listitem").count()).toBeLessThan(30)
  await expect(list.getByRole("listitem").first()).toHaveAttribute(
    "aria-setsize",
    "10000"
  )
  await list.locator("..").evaluate((el) => (el.scrollTop = 32 * 5000))
  await expect(list.getByText("Entry 5001", { exact: true })).toBeVisible()
  await expect(list.getByText("Entry 1", { exact: true })).toHaveCount(0)
  expect(await list.getByRole("listitem").count()).toBeLessThan(30)
})

test("virtualizer find in page: a match on a row that isn't rendered scrolls to it, and the row holds the matched text", async ({
  page,
}) => {
  await openBehaviors(page, "create-virtualizer")
  const list = page.getByRole("list", { name: "Invoices" })
  await expect(list.locator("[data-findable-layer]")).toHaveCount(2)
  // Every row's number in page order, as find in page walks the text.
  const ids = () =>
    list.evaluate((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const found: number[] = []
      while (walker.nextNode()) {
        const match = /^INV-(\d+)$/.exec(walker.currentNode.textContent ?? "")
        if (match) {
          found.push(Number(match[1]))
        }
      }
      return found
    })
  const all = Array.from({ length: 10000 }, (_, index) => index + 1)
  expect(await ids()).toEqual(all)
  // A text fragment goes through the same match and reveal as the find bar, once the example has mounted.
  await page.goto(`${page.url().split("#")[0]}#:~:text=INV%2D08888`)
  const row = list.getByRole("listitem").filter({ hasText: "INV-08888" })
  await expect(row).toBeInViewport()
  await expect(row.locator("span").first()).toHaveText("INV-08888")
  await expect.poll(ids).toEqual(all)
})

test("virtualizer measure: rows take their own heights, sizes follow a flip, and reset measures again", async ({
  page,
}) => {
  await openBehaviors(page, "create-virtualizer")
  const list = page.getByRole("list", { name: "Notes" })
  await list.scrollIntoViewIfNeeded()
  const heights = await list
    .getByRole("listitem")
    .evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().height))
    )
  expect(new Set(heights).size).toBeGreaterThan(1)
  expect(await stacked(list)).toBe(true)
  const size = async () => Number(await list.getAttribute("data-size"))
  const before = await size()
  await page
    .locator('[data-slot="notebook-action"]', { hasText: "Larger Text" })
    .click()
  await expect.poll(size).toBeGreaterThan(before)
  expect(await stacked(list)).toBe(true)
  await page
    .locator('[data-slot="notebook-action"]', { hasText: "Newest First" })
    .click()
  await expect(list.getByRole("listitem").first()).toHaveText(/^500\. /)
  await expect.poll(() => stacked(list)).toBe(true)
})

test("virtualizer jump: rows scroll into view below the header, more load near the end, and focus stays", async ({
  page,
}) => {
  await openBehaviors(page, "create-virtualizer")
  const list = page.getByRole("list", { name: "Contacts" })
  const scroller = list.locator("..")
  const action = (text: string) =>
    page.locator('[data-slot="contacts-action"]', { hasText: text })
  await scroller.scrollIntoViewIfNeeded()
  await action("Center 50").click()
  const row = list.getByRole("listitem").filter({ hasText: /^Tomasz 50$/ })
  await expect(row).toBeInViewport()
  await action("Show 80").click()
  await expect(
    list.getByRole("listitem").filter({ hasText: /^Tomasz 80$/ })
  ).toBeInViewport()
  await action("Last").click()
  await expect(scroller.getByText("200 contacts")).toBeVisible()
  await action("First").click()
  const first = list.getByRole("listitem").filter({ hasText: /^Hollis 1$/ })
  const header = (await scroller.getByText(/contacts$/).boundingBox())!
  await expect
    .poll(async () => (await first.boundingBox())!.y)
    .toBeGreaterThanOrEqual(header.y + header.height - 1)
  await first.click()
  await scroller.evaluate((el) => (el.scrollTop = 2400))
  await expect(
    list.getByRole("listitem").filter({ hasText: /^Hollis 81$/ })
  ).toBeAttached()
  await expect(first).toBeAttached()
  await expect(first).toBeFocused()
})

test("virtualizer horizontal: only the days in view are in the page, across", async ({
  page,
}) => {
  await openBehaviors(page, "create-virtualizer")
  const days = page.getByRole("list", { name: "Days" })
  await days.scrollIntoViewIfNeeded()
  await expect(days.getByText("Jan 1", { exact: true })).toBeVisible()
  expect(await days.getByRole("listitem").count()).toBeLessThan(20)
  await days.locator("..").evaluate((el) => (el.scrollLeft = 56 * 180))
  await expect(days.getByText("Jun 30", { exact: true })).toBeVisible()
  await expect(days.getByText("Jan 1", { exact: true })).toHaveCount(0)
})
