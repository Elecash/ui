import type { Page } from "@playwright/test"
import { expect, test } from "../fixtures"

// A list of steps, each a button, with one tab stop and arrow keys between
// them. The current step has `aria-current="step"`, and its panel shows.

const step = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
const changes = (page: Page) => page.getByTestId("changes")
const panel = (page: Page) =>
  page.locator('[data-slot="stepper-panel"]:not([hidden])')

test.describe("a stepper", () => {
  test.beforeEach(async ({ open }) => {
    await open("stepper")
  })

  test("the steps are a list of buttons named by their titles", async ({
    page,
  }) => {
    const list = page.getByRole("list")
    await expect(list.getByRole("listitem")).toHaveCount(4)
    await expect(step(page, "Address")).toHaveAccessibleDescription(
      "Where it ships"
    )
    await expect(step(page, "Address")).toHaveAttribute("aria-current", "step")
    await expect(panel(page)).toHaveText("Address form")
  })

  test("Tab lands on the current step only, then leaves the list", async ({
    page,
    tab,
  }) => {
    await page.getByRole("button", { name: "Before" }).focus()
    await tab()
    await expect(step(page, "Address")).toBeFocused()
    await tab()
    await expect(page.getByRole("button", { name: "Back" })).toBeFocused()
  })

  test("arrow keys move between every step, and a step out of reach stays disabled", async ({
    page,
  }) => {
    await step(page, "Address").focus()
    await page.keyboard.press("ArrowRight")
    await expect(step(page, "Shipping")).toBeFocused()
    // Payment is two steps ahead, out of reach in a linear stepper.
    await page.keyboard.press("ArrowRight")
    await expect(step(page, "Payment")).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(step(page, "Address")).toHaveAttribute("aria-current", "step")
    await page.keyboard.press("End")
    await expect(step(page, "Review")).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(step(page, "Address")).toBeFocused()
  })

  test("pressing a step makes it current and shows its panel", async ({
    page,
  }) => {
    await step(page, "Shipping").click()
    await expect(step(page, "Shipping")).toHaveAttribute("aria-current", "step")
    await expect(step(page, "Address")).toHaveAttribute("data-complete", "")
    await expect(panel(page)).toHaveText("Shipping form")
    await expect(changes(page)).toHaveText("shipping:item-press")
  })

  test("a step out of reach is disabled and pressing it does nothing", async ({
    page,
  }) => {
    await expect(step(page, "Payment")).toHaveAttribute("aria-disabled", "true")
    await step(page, "Payment").click({ force: true })
    await expect(step(page, "Address")).toHaveAttribute("aria-current", "step")
    await expect(changes(page)).toHaveText("")
  })

  test("Next and Back move a step at a time and stop at the ends", async ({
    page,
  }) => {
    const back = page.getByRole("button", { name: "Back" })
    const next = page.getByRole("button", { name: "Next" })
    await expect(back).toHaveAttribute("aria-disabled", "true")
    for (const name of ["Shipping", "Payment", "Review"]) {
      await next.click()
      await expect(step(page, name)).toHaveAttribute("aria-current", "step")
    }
    await expect(next).toHaveAttribute("aria-disabled", "true")
    await back.click()
    await expect(step(page, "Payment")).toHaveAttribute("aria-current", "step")
    await expect(changes(page)).toHaveText(
      "shipping:next-press payment:next-press review:next-press payment:previous-press"
    )
  })

  test("after Next, Tab from the list's start lands on the new current step", async ({
    page,
    tab,
  }) => {
    await page.getByRole("button", { name: "Next" }).click()
    await page.getByRole("button", { name: "Before" }).focus()
    await tab()
    await expect(step(page, "Shipping")).toBeFocused()
  })

  test("a controller jumps to a step it can reach", async ({ page }) => {
    await page.getByRole("button", { name: "Go to Review" }).click()
    await expect(step(page, "Address")).toHaveAttribute("aria-current", "step")
    await page.getByRole("button", { name: "Next" }).click()
    await page.getByRole("button", { name: "Next" }).click()
    await page.getByRole("button", { name: "Go to Review" }).click()
    await expect(step(page, "Review")).toHaveAttribute("aria-current", "step")
  })
})

test.describe("options", () => {
  test("steps marked completed let a linear stepper jump past them", async ({
    page,
    open,
  }) => {
    await open("stepper", { completed: "shipping" })
    await expect(step(page, "Shipping")).toHaveAttribute("data-complete", "")
    await step(page, "Payment").click()
    await expect(step(page, "Payment")).toHaveAttribute("aria-current", "step")
  })

  test("a stepper that isn't linear reaches any step, but never a disabled one", async ({
    page,
    open,
  }) => {
    await open("stepper", { linear: "false", disabled: "payment" })
    await step(page, "Review").click()
    await expect(step(page, "Review")).toHaveAttribute("aria-current", "step")
    await expect(step(page, "Payment")).toHaveAttribute("aria-disabled", "true")
    await page.getByRole("button", { name: "Back" }).click()
    await expect(step(page, "Shipping")).toHaveAttribute("aria-current", "step")
  })

  test("a vertical stepper moves with the up and down arrows", async ({
    page,
    open,
  }) => {
    await open("stepper", { orientation: "vertical", value: "shipping" })
    await step(page, "Shipping").focus()
    await page.keyboard.press("ArrowUp")
    await expect(step(page, "Address")).toBeFocused()
  })
})
