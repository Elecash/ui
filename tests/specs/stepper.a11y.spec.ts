import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import { expect, test } from "../fixtures"

async function audit(page: Page) {
  // Page structure rules are about the fixture page, not the components.
  const results = await new AxeBuilder({ page })
    .disableRules(["region", "landmark-one-main", "page-has-heading-one"])
    .analyze()
  return results.violations.map(
    (violation) => `${violation.id}: ${violation.help}`
  )
}

test("no axe violations at rest", async ({ page, open }) => {
  await open("stepper")
  expect(await audit(page)).toEqual([])
})

test("no axe violations in a vertical stepper part way through", async ({
  page,
  open,
}) => {
  await open("stepper", {
    orientation: "vertical",
    value: "payment",
    disabled: "review",
  })
  expect(await audit(page)).toEqual([])
})

// Every implementation must expose the same accessibility tree.
test("accessibility tree", async ({ page, open }) => {
  await open("stepper", { value: "shipping" })
  await expect(page.locator('[data-slot="stepper"]')).toMatchAriaSnapshot(`
    - group "Checkout":
      - list:
        - listitem:
          - button "Address"
          - text: Address Where it ships
        - listitem:
          - button "Shipping"
          - text: Shipping How fast it comes
        - listitem:
          - button "Payment"
          - text: Payment How you pay
        - listitem:
          - button "Review" [disabled]
          - text: Review Check and place it
      - group "Shipping": Shipping form
      - button "Back"
      - button "Next"
  `)
})
