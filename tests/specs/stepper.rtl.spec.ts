import { expect, test } from "../fixtures"

// Right to left, arrows follow the screen: ArrowLeft moves to the next step.

const step = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("button", { name, exact: true })

test("in a horizontal stepper, ArrowLeft moves to the next step and ArrowRight to the previous one", async ({
  page,
  open,
}) => {
  await open("stepper", { dir: "rtl" })
  await step(page, "Address").focus()
  await page.keyboard.press("ArrowLeft")
  await expect(step(page, "Shipping")).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(step(page, "Address")).toBeFocused()
  expect(await page.evaluate(() => document.dir)).toBe("rtl")
})

test("in a vertical stepper, Up and Down work as they do left to right", async ({
  page,
  open,
}) => {
  await open("stepper", { dir: "rtl", orientation: "vertical" })
  await step(page, "Address").focus()
  await page.keyboard.press("ArrowDown")
  await expect(step(page, "Shipping")).toBeFocused()
  await page.keyboard.press("ArrowLeft")
  await expect(step(page, "Shipping")).toBeFocused()
})
