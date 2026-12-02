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
  const { errors } = await openBehaviors(page, "create-popup")
  await expect(page.locator("[data-example]")).toHaveCount(10)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("own popup: Escape, a press outside and Done each close it, and focus goes back", async ({
  page,
}) => {
  await openBehaviors(page, "create-popup")
  const trigger = page.getByRole("button", { name: "Invite", exact: true })
  await trigger.scrollIntoViewIfNeeded()
  const popover = page.getByRole("dialog", { name: "Invite" })
  await trigger.click()
  await expect(popover).toBeVisible()
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await page.keyboard.press("Escape")
  await expect(popover).toBeHidden()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await expect(popover).toBeVisible()
  const corner = (await page
    .locator('[data-example="behaviors/popup-own"]')
    .boundingBox())!
  await page.mouse.click(corner.x + 5, corner.y + 5)
  await expect(popover).toBeHidden()
  await trigger.click()
  await popover.getByRole("button", { name: "Done" }).click()
  await expect(popover).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("presets: a popover, a modal dialog and a tooltip from the same primitive", async ({
  page,
}) => {
  await openBehaviors(page, "create-popup")
  const filters = page.getByRole("button", { name: "Filters", exact: true })
  await filters.scrollIntoViewIfNeeded()
  await filters.click()
  const panel = page.getByRole("dialog", { name: "Filters" })
  await expect(panel).toBeVisible()
  await expect(panel).not.toHaveAttribute("aria-modal", "true")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Rename", exact: true }).click()
  const dialog = page.getByRole("dialog", { name: "Rename file" })
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAttribute("aria-modal", "true")
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Tab")
  }
  expect(
    await dialog.evaluate((el) => el.contains(document.activeElement)),
    "focus stays inside while it's open"
  ).toBe(true)
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(dialog).toBeHidden()
  const help = page.getByRole("button", { name: "Help" })
  await help.hover()
  await expect(page.locator("[data-slot=help-content]")).toBeVisible()
  await expect(help).toHaveAccessibleDescription(/Filters narrow the list/)
})

test("options: reasons, modal, open on hover and refusing a dismissal", async ({
  page,
}) => {
  await openBehaviors(page, "create-popup")
  const example = page.locator('[data-example="behaviors/popup-options"]')
  const cart = example.getByRole("button", { name: "Cart", exact: true })
  await cart.scrollIntoViewIfNeeded()
  const status = lastLog(example)
  const count = example.getByRole("button", { name: /^Likes/ })
  const content = page.getByRole("dialog", { name: "Cart" })
  await cart.click()
  await expect(status).toHaveText("Opened by trigger-press")
  await page.keyboard.press("Escape")
  await expect(status).toHaveText("Closed by escape-key")
  await cart.click()
  await count.click()
  await expect(status, "not modal: a press outside closes it").toHaveText(
    "Closed by outside-press"
  )
  await expect(
    count,
    "not modal: the press reaches the button beneath"
  ).toHaveText("Likes 1")
  await example.getByRole("checkbox", { name: "Modal" }).check()
  await cart.click()
  await expect(count).toHaveAttribute("inert", "")
  const box = (await count.boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(content, "modal: the press closes it").toBeHidden()
  await expect(
    count,
    "modal: the press doesn't reach the button beneath"
  ).toHaveText("Likes 1")
  await example.getByRole("checkbox", { name: "Modal" }).uncheck()
  await example.getByRole("checkbox", { name: "Dismissible" }).uncheck()
  await cart.click()
  await page.keyboard.press("Escape")
  await expect(status).toHaveText("Kept open: escape-key")
  await expect(content).toBeVisible()
  await content.getByRole("button", { name: "Check Out" }).click()
  await expect(status).toHaveText("Closed by close-press")
  await expect(content).toBeHidden()
  await example.getByRole("checkbox", { name: "Dismissible" }).check()
  await example.getByRole("checkbox", { name: "Open on hover" }).check()
  await cart.hover()
  await expect(status).toHaveText("Opened by trigger-hover")
})

test("options: a press on a control under the cart as it fades out reaches the control", async ({
  page,
}) => {
  await openBehaviors(page, "create-popup")
  const example = page.locator('[data-example="behaviors/popup-options"]')
  const cart = example.getByRole("button", { name: "Cart", exact: true })
  await cart.scrollIntoViewIfNeeded()
  const content = page.locator('[data-slot="cart-content"]')
  const modal = example.getByRole("checkbox", { name: "Modal" })
  await cart.click()
  const popup = (await content.boundingBox())!
  const box = (await modal.boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  const covered =
    x > popup.x &&
    x < popup.x + popup.width &&
    y > popup.y &&
    y < popup.y + popup.height
  expect(covered, "the cart covers the checkbox").toBe(true)
  await expect(content).toHaveCSS("opacity", "1")
  await page.addStyleTag({
    content:
      '[data-slot="cart-content"] { transition-duration: 10s !important; }',
  })
  await page.keyboard.press("Escape")
  await expect(content).toHaveAttribute("data-ending-style", "")
  await modal.check()
  await expect(content, "it's still fading out").toHaveAttribute(
    "data-ending-style",
    ""
  )
})

test("payload: every avatar opens the same card with its own person", async ({
  page,
}) => {
  await openBehaviors(page, "create-popup")
  const hollis = page.getByRole("button", { name: "Hollis Grant" })
  await hollis.scrollIntoViewIfNeeded()
  await hollis.click()
  const card = page.getByRole("dialog", { name: "Hollis Grant" })
  await expect(card).toBeVisible()
  await expect(card).toHaveAccessibleDescription("Engineering")
  await expect(lastLog(hollis)).toHaveText("Hollis Grant, by trigger-press")
  await expect(card.locator("[data-slot=team-card-arrow]")).toHaveAttribute(
    "data-side",
    "bottom"
  )
  const ines = page.getByRole("button", { name: "Inès Moreau" })
  await ines.click()
  const moved = page.getByRole("dialog", { name: "Inès Moreau" })
  await expect(moved).toBeVisible()
  await expect(moved).toHaveAccessibleDescription("Design")
  const offset = async () => {
    const at = (await moved.boundingBox())!
    const from = (await ines.boundingBox())!
    return Math.abs(at.x + at.width / 2 - (from.x + from.width / 2))
  }
  await expect.poll(offset).toBeLessThan(2)
  await expect(lastLog(hollis)).toHaveText("Inès Moreau, by trigger-press")
})

test("link preview: resting on a link previews its page, with its image", async ({
  page,
}) => {
  await openBehaviors(page, "create-popup")
  const link = page.getByRole("link", { name: "popup layer" })
  await link.scrollIntoViewIfNeeded()
  await link.hover()
  const preview = page.locator("[data-slot=link-preview-content]")
  await expect(preview).toBeVisible()
  await expect(preview).toContainText("The top layer, placement, presence")
  await expect(preview.locator("img")).toHaveCount(1)
  await page.getByRole("link", { name: "motion", exact: true }).hover()
  await expect(preview).toContainText("Presence and gesture physics")
  await expect(preview.locator("img")).toHaveCount(0)
})

test("compose: our Popover opens your picker, and a pick closes it", async ({
  page,
}) => {
  await openBehaviors(page, "create-popup")
  const trigger = page.getByRole("button", { name: "React", exact: true })
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()
  const picker = page.getByRole("dialog", { name: "React" })
  await expect(picker).toBeVisible()
  await picker.getByRole("button", { name: "🚀" }).click()
  await expect(picker).toBeHidden()
  await expect(lastLog(trigger)).toHaveText("Reacted with 🚀")
  await trigger.click()
  await page.keyboard.press("Escape")
  await expect(picker).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("controller: open() places our Popover at the pointer, hands it a payload and says how it closed", async ({
  page,
}) => {
  await openBehaviors(page, "create-popup")
  const card = page.getByRole("button", { name: "Card", exact: true })
  await card.scrollIntoViewIfNeeded()
  const box = (await card.boundingBox())!
  await page.mouse.click(box.x + 40, box.y + 30)
  const popover = page
    .locator('[data-slot="popover-content"]')
    .filter({ hasText: "A note at" })
  await expect(popover).toBeVisible()
  await expect(popover.locator("[data-spot]")).toHaveText(
    /A note at (39|40|41), (29|30|31)$/
  )
  const at = (await popover.boundingBox())!
  expect(Math.abs(at.x - (box.x + 40))).toBeLessThan(2)
  await page.keyboard.press("Escape")
  await expect(lastLog(card)).toHaveText("Closed by escape-key (keyboard)")
  await page.mouse.click(box.x + 60, box.y + 60)
  await popover.getByRole("button", { name: "Keep" }).click()
  await expect(lastLog(card)).toHaveText(/^Closed by imperative \(\w+\), kept$/)
  await page.getByRole("checkbox", { name: "Close by itself" }).check()
  await page.mouse.click(box.x + 60, box.y + 60)
  await expect(popover).toBeVisible()
  await expect(popover).toBeHidden({ timeout: 4000 })
  await expect(lastLog(card)).toHaveText(/^Closed by imperative/)
})
