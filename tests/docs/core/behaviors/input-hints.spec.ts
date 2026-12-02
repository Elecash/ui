import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "input-hints")
  await expect(page.locator("[data-example]")).toHaveCount(4)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("input hints: each field gets its keyboard and Return key", async ({
  page,
}) => {
  await openBehaviors(page, "input-hints")
  const form = page
    .locator("form")
    .filter({ has: page.getByRole("textbox", { name: "Verification code" }) })
  const email = form.getByRole("textbox", { name: "Email" })
  await expect(email).toHaveAttribute("inputmode", "email")
  await expect(email).toHaveAttribute("enterkeyhint", "next")
  await expect(email).toHaveAttribute("autocapitalize", "none")
  await expect(
    form.getByRole("textbox", { name: "Verification code" })
  ).toHaveAttribute("autocomplete", "one-time-code")
  await expect(form.getByRole("textbox", { name: "Message" })).toHaveAttribute(
    "enterkeyhint",
    "send"
  )
})
