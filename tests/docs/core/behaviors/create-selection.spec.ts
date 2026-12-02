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
  const { errors } = await openBehaviors(page, "create-selection")
  await expect(page.locator("[data-example]")).toHaveCount(7)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("selection: clicks choose, Shift-clicks take a range, Control-clicks toggle, Control+A selects all", async ({
  page,
}) => {
  await openBehaviors(page, "create-selection")
  const demo = page.locator('[data-example="behaviors/selection"]')
  const list = demo.getByRole("listbox", { name: "Files" })
  const file = (name: string) => list.getByRole("option", { name })
  await file("budget.xlsx").click()
  await file("slides.key").click({ modifiers: ["Shift"] })
  await expect(list.locator('[aria-selected="true"]')).toHaveCount(3)
  await file("photo.jpg").click({ modifiers: ["ControlOrMeta"] })
  await expect(file("photo.jpg")).toHaveAttribute("aria-selected", "false")
  await expect(lastLog(list)).toContainText("2 selected")
  await page.keyboard.press("ControlOrMeta+a")
  await expect(lastLog(list)).toContainText("6 selected")
})

test("selection: Shift with the arrows extends from the focused file", async ({
  page,
}) => {
  await openBehaviors(page, "create-selection")
  const demo = page.locator('[data-example="behaviors/selection"]')
  const list = demo.getByRole("listbox", { name: "Files" })
  await list.getByRole("option", { name: "notes.md" }).click()
  await page.keyboard.press("Shift+ArrowDown")
  await page.keyboard.press("Shift+ArrowDown")
  await expect(lastLog(list)).toContainText("3 selected")
})

test("choose one: a click chooses, Space clears the chosen plan, and Enter goes on with it", async ({
  page,
}) => {
  await openBehaviors(page, "create-selection")
  const list = page.getByRole("listbox", { name: "Plan" })
  const chosen = lastLog(list)
  await list.getByRole("option", { name: "Pro" }).click()
  await expect(chosen).toHaveText("Chose Pro")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Space")
  await expect(chosen).toHaveText("Chose Team")
  await expect(list.locator('[aria-selected="true"]')).toHaveCount(1)
  await page.keyboard.press("Space")
  await expect(chosen).toHaveText("Cleared the plan")
  await page.keyboard.press("Space")
  await page.keyboard.press("Enter")
  await expect(chosen).toHaveText("Continuing with Team")
})

test("choose many: each click adds or takes off one topping", async ({
  page,
}) => {
  await openBehaviors(page, "create-selection")
  const list = page.getByRole("listbox", { name: "Toppings" })
  const selected = list.locator('[aria-selected="true"]')
  await expect(selected).toHaveText(["Cheese"])
  await list.getByRole("option", { name: "Olives" }).click()
  await expect(selected).toHaveText(["Cheese", "Olives"])
  await list.getByRole("option", { name: "Cheese" }).click()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Space")
  await expect(selected).toHaveText(["Basil", "Olives"])
})

test("ranges: a range adds to what was selected, or replaces it with the box ticked", async ({
  page,
}) => {
  await openBehaviors(page, "create-selection")
  const demo = page.locator('[data-example="behaviors/selection"]')
  const list = demo.getByRole("listbox", { name: "Files" })
  const file = (name: string) => list.getByRole("option", { name })
  await file("notes.md").click()
  await file("photo.jpg").click({ modifiers: ["ControlOrMeta"] })
  await file("slides.key").click({ modifiers: ["Shift"] })
  await expect(list.locator('[aria-selected="true"]')).toHaveText([
    "notes.md",
    "photo.jpg",
    "slides.key",
  ])
  await page
    .getByRole("checkbox", { name: "Ranges replace the selection" })
    .check()
  await file("notes.md").click()
  await file("photo.jpg").click({ modifiers: ["ControlOrMeta"] })
  await file("draft.docx").click({ modifiers: ["Shift"] })
  await expect(list.locator('[aria-selected="true"]')).toHaveText([
    "photo.jpg",
    "slides.key",
    "draft.docx",
  ])
})

test("selectable: owners stay selected through clicks and select all", async ({
  page,
}) => {
  await openBehaviors(page, "create-selection")
  const list = page.getByRole("listbox", { name: "Members" })
  const selected = list.locator('[aria-selected="true"]')
  await expect(selected).toHaveCount(1)
  await list
    .getByRole("option", { name: /^Hollis Grant/ })
    .click({ force: true })
  await expect(selected).toHaveCount(1)
  await page.keyboard.press("ControlOrMeta+a")
  await expect(selected).toHaveCount(5)
  await page.keyboard.press("ControlOrMeta+a")
  await expect(selected).toHaveCount(1)
  await expect(
    list.getByRole("option", { name: /^Hollis Grant/ })
  ).toHaveAttribute("aria-selected", "true")
})
