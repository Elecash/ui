import { expect } from "@playwright/test"
import { testExamples } from "./docs-helpers"

// Each example's check, in the order they appear on the Stepper page.
testExamples("stepper", {
  demo: async (preview) => {
    const step = (name: string) =>
      preview.getByRole("button", { name, exact: true })
    await expect(step("Payment")).toHaveAttribute("aria-disabled", "true")
    await preview.getByRole("button", { name: "Next" }).click()
    await expect(step("Shipping")).toHaveAttribute("aria-current", "step")
    await expect(preview.getByText("Choose standard")).toBeVisible()
  },
  vertical: async (preview) => {
    const invite = preview.getByRole("button", { name: "Invite", exact: true })
    await preview.getByRole("button", { name: "Skip to Invite" }).click()
    await expect(invite).toHaveAttribute("aria-current", "step")
    await expect(preview.getByRole("button", { name: "Next" })).toHaveAttribute(
      "aria-disabled",
      "true"
    )
  },
  free: async (preview) => {
    const publish = preview.getByRole("button", {
      name: "Publish",
      exact: true,
    })
    await publish.click()
    await expect(publish).toHaveAttribute("aria-current", "step")
  },
})
