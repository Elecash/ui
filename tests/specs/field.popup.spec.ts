import { expect, test } from "../fixtures"
import { fieldPopupFixture as f } from "../fixtures/field"

// A combobox's own input is the Field's control, also while a sheet holds it
// in the header at the top of the popup, where the Field doesn't reach otherwise.

test("a combobox's input is the field's control", async ({ page, open }) => {
  await open("field-popup")
  await expect(
    page.getByRole("combobox", { name: f.project.label })
  ).toHaveAccessibleDescription(new RegExp(f.project.description))
})

test("a combobox's input stays the field's control while a sheet holds it in its header", async ({
  page,
  open,
}) => {
  await open("field-popup", { presentation: "sheet" })
  await page.getByRole("combobox", { name: f.project.label }).press("ArrowDown")
  const input = page
    .locator('[data-slot="combobox-header"]')
    .getByRole("combobox", { name: f.project.label })
  await expect(input).toBeVisible()
  await expect(input).toHaveAccessibleDescription(
    new RegExp(f.project.description)
  )
})

test("a combobox's trigger is the field's control when its input is in the popup", async ({
  page,
  open,
}) => {
  await open("field-popup", { "in-popup": "" })
  const trigger = page.getByRole("button", {
    name: `${f.project.label} ${f.project.items[0].label}`,
    exact: true,
  })
  await expect(trigger).toHaveAttribute("aria-expanded", "false")
  await expect(trigger).toHaveAccessibleDescription(
    new RegExp(f.project.description)
  )
})
