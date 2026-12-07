import type { Page } from "@playwright/test"
import { expect, test } from "../fixtures"
import { dialogViewportFixture } from "../fixtures/dialog-viewport"

// A dialog in a viewport the app placed: the viewport goes into the top layer
// and scrolls, and the dialog sits in it.

const { nested } = dialogViewportFixture

const dialog = (page: Page) =>
  page.getByRole("dialog", { name: dialogViewportFixture.title })
const trigger = (page: Page) =>
  page.getByRole("button", { name: dialogViewportFixture.trigger })
const viewport = (page: Page) => page.locator('[data-slot="dialog-viewport"]')
const nestedDialog = (page: Page) =>
  page.getByRole("dialog", { name: nested.title })
const openChanges = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __openChanges?: string[] }).__openChanges ?? []
  )
const inTopLayer = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => el.matches(":popover-open"))

// The viewport's own padding, left of the dialog.
const pressViewport = (page: Page) => page.mouse.click(8, 300)

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 600 })
})

test("the viewport goes into the top layer with the dialog in it", async ({
  page,
  open,
}) => {
  await open("dialog-viewport")
  await trigger(page).click()
  await expect(dialog(page)).toBeVisible()
  await expect(viewport(page)).toHaveCount(1)
  expect(await inTopLayer(page, '[data-slot="dialog-viewport"]')).toBe(true)
  await expect(
    viewport(page).locator("> [data-slot=dialog-content]")
  ).toBeVisible()
  expect(await inTopLayer(page, '[data-slot="dialog-content"]')).toBe(false)
  await expect(viewport(page)).toHaveAttribute("data-open", "")
  await expect(viewport(page)).toHaveAttribute("data-presentation", "dialog")
})

test("the viewport covers the page and scrolls a dialog taller than it, and the page stays where it was", async ({
  page,
  open,
}) => {
  await open("dialog-viewport")
  await trigger(page).click()
  await expect(dialog(page)).toBeVisible()
  expect(await viewport(page).boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 900,
    height: 600,
  })
  const top = (await dialog(page).boundingBox())!.y
  await viewport(page).evaluate((el) => el.scrollTo(0, 400))
  await expect
    .poll(async () => (await dialog(page).boundingBox())!.y)
    .toBe(top - 400)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test("a press on the viewport outside the dialog closes it as an outside press, and focus returns to the trigger", async ({
  page,
  open,
}) => {
  await open("dialog-viewport")
  await trigger(page).click()
  await expect(dialog(page)).toBeVisible()
  await pressViewport(page)
  await expect(dialog(page)).toBeHidden()
  await expect(trigger(page)).toBeFocused()
  expect(await openChanges(page)).toEqual([
    "dialog:true:trigger-press",
    "dialog:false:outside-press",
  ])
})

test("a press inside the dialog keeps it open", async ({ page, open }) => {
  await open("dialog-viewport")
  await trigger(page).click()
  await dialog(page)
    .getByText(dialogViewportFixture.long, { exact: true })
    .click()
  await expect(dialog(page)).toBeVisible()
  expect(await openChanges(page)).toEqual(["dialog:true:trigger-press"])
})

test("with closeOnOutsidePress false, a press on the viewport keeps it open", async ({
  page,
  open,
}) => {
  await open("dialog-viewport", { outside: "false" })
  await trigger(page).click()
  await expect(dialog(page)).toBeVisible()
  await pressViewport(page)
  await expect(dialog(page)).toBeVisible()
  expect(await openChanges(page)).toEqual(["dialog:true:trigger-press"])
})

test("Tab stays inside the dialog, and Escape closes it", async ({
  page,
  open,
  tab,
}) => {
  await open("dialog-viewport")
  await trigger(page).click()
  const inside = dialog(page).getByRole("button")
  await expect(inside.first()).toBeFocused()
  await tab()
  await expect(inside.last()).toBeFocused()
  await tab()
  await expect(inside.first()).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(dialog(page)).toBeHidden()
  await expect(trigger(page)).toBeFocused()
})

test("a dialog nested in the content goes into the top layer itself, above the viewport", async ({
  page,
  open,
}) => {
  await open("dialog-viewport")
  await trigger(page).click()
  await page.getByRole("button", { name: nested.trigger }).click()
  await expect(nestedDialog(page)).toBeVisible()
  expect(
    await nestedDialog(page).evaluate((el) => el.matches(":popover-open"))
  ).toBe(true)
  await expect(viewport(page)).toHaveCount(1)
  await nestedDialog(page).getByRole("button", { name: nested.close }).click()
  await expect(nestedDialog(page)).toBeHidden()
  await expect(dialog(page)).toBeVisible()
})

test("kept mounted, the viewport stays in the page with its content, hidden, while the dialog is closed", async ({
  page,
  open,
}) => {
  await open("dialog-viewport", { "keep-mounted": "" })
  await expect(viewport(page)).toHaveCount(1)
  await expect(viewport(page)).toBeHidden()
  await expect(viewport(page).locator(".dialog-page")).toHaveCount(1)
  await expect(viewport(page)).toHaveAttribute("data-closed", "")
  await trigger(page).click()
  await expect(dialog(page)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(viewport(page)).toBeHidden()
  await expect(viewport(page)).toHaveCount(1)
})

test("a dialog open from the start shows in its viewport", async ({
  page,
  open,
}) => {
  await open("dialog-viewport", { open: "" })
  await expect(dialog(page)).toBeVisible()
  expect(await inTopLayer(page, '[data-slot="dialog-viewport"]')).toBe(true)
})

test("a dialog open in server HTML hydrates in its viewport without mismatches", async ({
  page,
  open,
  framework,
}) => {
  test.skip(!framework.endsWith("-ssr"), "Only for server-rendered fixtures.")
  await open("dialog-viewport", { open: "" })
  await expect(dialog(page)).toBeVisible()
  expect(await inTopLayer(page, '[data-slot="dialog-viewport"]')).toBe(true)
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __hydrationErrors: string[] }).__hydrationErrors
    )
  ).toEqual([])
})

test("presented as a sheet, the dialog rises in the viewport the app placed", async ({
  page,
  open,
}) => {
  await open("dialog-viewport", { presentation: "sheet" })
  await trigger(page).click()
  await expect(dialog(page)).toBeVisible()
  await expect(dialog(page)).toHaveAttribute("data-presentation", "sheet")
  await expect(viewport(page)).toHaveCount(1)
  await expect(viewport(page)).toHaveAttribute("data-presentation", "sheet")
  await expect(
    viewport(page).locator("> [data-slot=dialog-content]")
  ).toBeVisible()
})

test("a sheet in a container, which makes its own viewport there, warns about nothing", async ({
  page,
  open,
  framework,
}) => {
  test.skip(framework.endsWith("-ssr"), "A server has no container to find.")
  const warnings: string[] = []
  page.on("console", (message) => {
    if (message.type() === "warning") {
      warnings.push(message.text())
    }
  })
  await open("dialog", { presentation: "sheet", container: "portal-root" })
  await page.getByRole("button", { name: "Edit profile" }).click()
  await expect(
    page.getByRole("dialog", { name: "Profile settings" })
  ).toBeVisible()
  expect(warnings.filter((text) => text.includes("viewport"))).toEqual([])
})

// An app centers a dialog with an element of its own between the two parts.
const centered = (page: Page) =>
  viewport(page).locator("> .dialog-center > [data-slot=dialog-content]")

test("an element between the viewport and the dialog stays between them", async ({
  page,
  open,
}) => {
  await open("dialog-viewport", { wrapped: "" })
  await trigger(page).click()
  await expect(centered(page)).toBeVisible()
  await expect(dialog(page)).toHaveAttribute("data-viewport", "")
  expect(await inTopLayer(page, '[data-slot="dialog-viewport"]')).toBe(true)
  await pressViewport(page)
  await expect(dialog(page)).toBeHidden()
})

test("presented as a sheet behind such an element, the dialog rises in the same viewport", async ({
  page,
  open,
}) => {
  await open("dialog-viewport", { wrapped: "", presentation: "sheet" })
  await trigger(page).click()
  await expect(dialog(page)).toHaveAttribute("data-presentation", "sheet")
  await expect(viewport(page)).toHaveCount(1)
  await expect(centered(page)).toBeVisible()
})

test("in a container, the viewport moves there with such an element and the dialog still in it", async ({
  page,
  open,
  framework,
}) => {
  test.skip(framework.endsWith("-ssr"), "A server has no container to find.")
  await open("dialog-viewport", { wrapped: "", container: "portal-root" })
  await trigger(page).click()
  await expect(viewport(page)).toHaveCount(1)
  await expect(centered(page)).toBeVisible()
  await expect(
    page.locator("#portal-root > [data-slot=dialog-viewport]")
  ).toHaveCount(1)
})
