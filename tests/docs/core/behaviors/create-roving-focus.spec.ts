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
  const { errors } = await openBehaviors(page, "create-roving-focus")
  await expect(page.locator("[data-example]")).toHaveCount(11)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("roving focus: one tab stop, arrows and End move along the toolbar", async ({
  page,
}) => {
  await openBehaviors(page, "create-roving-focus")
  const demo = page.locator('[data-example="behaviors/roving-focus"]')
  const toolbar = demo.getByRole("toolbar", { name: "Formatting" })
  await expect(toolbar.locator('[tabindex="0"]')).toHaveCount(1)
  await toolbar.getByRole("button", { name: "Bold" }).focus()
  await page.keyboard.press("ArrowRight")
  await expect(toolbar.getByRole("button", { name: "Italic" })).toBeFocused()
  await page.keyboard.press("End")
  await expect(toolbar.getByRole("button", { name: "Strike" })).toBeFocused()
})

test("roving focus: Tab skips disabled items, the arrows reach them, and the column wraps", async ({
  page,
}) => {
  await openBehaviors(page, "create-roving-focus")
  const toolbar = page.getByRole("toolbar", { name: "Edit" })
  await expect(toolbar.locator('[tabindex="0"]')).toHaveText("Cut")
  await toolbar.getByRole("button", { name: "Cut" }).focus()
  await page.keyboard.press("ArrowUp")
  await expect(toolbar.getByRole("button", { name: "Redo" })).toBeFocused()
  await expect(toolbar.getByRole("button", { name: "Redo" })).toHaveAttribute(
    "aria-disabled",
    "true"
  )
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("ArrowUp")
  await expect(toolbar.getByRole("button", { name: "Paste" })).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await expect(toolbar.getByRole("button", { name: "Undo" })).toBeFocused()
})

test("roving focus: the arrows skip the labels under a closed Labels row", async ({
  page,
}) => {
  await openBehaviors(page, "create-roving-focus")
  const folders = page.getByRole("group", { name: "Folders" })
  await folders.getByRole("button", { name: "Labels" }).focus()
  await page.keyboard.press("ArrowDown")
  await expect(folders.getByRole("button", { name: "Trash" })).toBeFocused()
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Enter")
  await expect(folders.getByRole("button", { name: "Labels" })).toHaveAttribute(
    "aria-expanded",
    "true"
  )
  await page.keyboard.press("ArrowDown")
  await expect(folders.getByRole("button", { name: "Work" })).toBeFocused()
  await page.keyboard.press("End")
  await expect(folders.getByRole("button", { name: "Trash" })).toBeFocused()
})

test("roving focus: a new tag takes focus once it renders, and the count follows", async ({
  page,
}) => {
  await openBehaviors(page, "create-roving-focus")
  const tags = page.getByRole("group", { name: "Tags" })
  await page.getByRole("textbox", { name: "New tag" }).fill("release")
  await page.keyboard.press("Enter")
  await expect(tags.getByRole("button", { name: "release" })).toBeFocused()
  await expect(lastLog(tags)).toHaveText("3 tags")
  await expect(tags.locator('[tabindex="0"]')).toHaveText("release")
  await page.keyboard.press("Home")
  await expect(tags.getByRole("button", { name: "design" })).toBeFocused()
})

test("roving focus: a shortcut in the field moves the toolbar's stop to its button", async ({
  page,
}) => {
  await openBehaviors(page, "create-roving-focus")
  const toolbar = page.getByRole("toolbar", { name: "Format", exact: true })
  await expect(toolbar.locator('[tabindex="0"]')).toHaveText("Bold")
  await page.getByRole("textbox", { name: "Notes" }).focus()
  await page.keyboard.press("Control+u")
  await expect(toolbar.locator('[tabindex="0"]')).toHaveText("Underline")
  await page.keyboard.press("Shift+Tab")
  await expect(toolbar.getByRole("button", { name: "Underline" })).toBeFocused()
})

test("roving focus: each option links to its explanation", async ({ page }) => {
  await openBehaviors(page, "create-roving-focus")
  for (const label of ["RovingFocusOptions"]) {
    const table = page.getByLabel(label, { exact: true })
    const fields = table.locator("dt")
    const links = table.getByRole("link")
    await expect(fields).not.toHaveCount(0)
    await expect(links).toHaveCount(await fields.count())
    for (const link of await links.all()) {
      const id = (await link.getAttribute("href"))!.slice(1)
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1)
    }
  }
})

test("roving focus: a custom move goes a row at a time on the keypad", async ({
  page,
}) => {
  await openBehaviors(page, "create-roving-focus")
  const keypad = page.getByRole("group", { name: "Keypad" })
  await expect(keypad.locator('[tabindex="0"]')).toHaveCount(1)
  await keypad.getByRole("button", { name: "1" }).focus()
  await page.keyboard.press("ArrowDown")
  await expect(keypad.getByRole("button", { name: "4" })).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(keypad.getByRole("button", { name: "5" })).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowDown")
  await expect(keypad.getByRole("button", { name: "8" })).toBeFocused()
  await page.keyboard.press("ArrowUp")
  await expect(keypad.getByRole("button", { name: "5" })).toBeFocused()
})

test("roving focus: Left and Right keep cycling around the ring", async ({
  page,
}) => {
  await openBehaviors(page, "create-roving-focus")
  const ring = page.getByRole("toolbar", { name: "Message" })
  await ring.getByRole("button", { name: "Reply" }).focus()
  for (const name of [
    "Label",
    "Delete",
    "Snooze",
    "Archive",
    "Forward",
    "Reply",
    "Label",
  ]) {
    await page.keyboard.press("ArrowLeft")
    await expect(ring.getByRole("button", { name, exact: true })).toBeFocused()
    await expect(ring.locator('[tabindex="0"]')).toHaveCount(1)
  }
  for (const name of [
    "Reply",
    "Forward",
    "Archive",
    "Snooze",
    "Delete",
    "Label",
    "Reply",
  ]) {
    await page.keyboard.press("ArrowRight")
    await expect(ring.getByRole("button", { name, exact: true })).toBeFocused()
  }
  await page.keyboard.press("End")
  await expect(ring.getByRole("button", { name: "Label" })).toBeFocused()
  await page.keyboard.press("Home")
  await expect(ring.getByRole("button", { name: "Reply" })).toBeFocused()
})
