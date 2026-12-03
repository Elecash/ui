import type { Page } from "@playwright/test"
import { expect, lastAction, test } from "../fixtures"
import { tabsNumbersFixture } from "../fixtures/tabs-numbers"

// Tabs valued with numbers. An attribute holds text, so web components hear text.
const [cart, shipping, payment] = tabsNumbersFixture.tabs

const tab = (page: Page, name: string) => page.getByRole("tab", { name })
const panel = (page: Page, name: string) => page.getByRole("tabpanel", { name })

test("a number picks the tab selected at first, and its panel shows", async ({
  page,
  open,
}) => {
  await open("tabs-numbers")
  await expect(tab(page, shipping.label)).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await expect(panel(page, shipping.label)).toHaveText(shipping.content)
  await expect(tab(page, cart.label)).toHaveAttribute("aria-selected", "false")
})

test("pressing a tab reports its number", async ({ page, open, framework }) => {
  await open("tabs-numbers")
  await tab(page, payment.label).click()
  await expect(panel(page, payment.label)).toHaveText(payment.content)
  expect(await lastAction(page)).toBe(
    framework.startsWith("web") ? "string:3" : "number:3"
  )
})

test("arrow keys move through tabs valued with numbers", async ({
  page,
  open,
  framework,
}) => {
  await open("tabs-numbers")
  await tab(page, shipping.label).focus()
  await page.keyboard.press("ArrowLeft")
  await expect(tab(page, cart.label)).toBeFocused()
  await expect(tab(page, cart.label)).toHaveAttribute("aria-selected", "true")
  expect(await lastAction(page)).toBe(
    framework.startsWith("web") ? "string:1" : "number:1"
  )
})
