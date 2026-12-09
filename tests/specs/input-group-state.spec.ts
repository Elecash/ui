import { expect, test } from "../fixtures"

// A controlled input whose own props read its group's state.

test("a controlled input whose props read the group's state can be emptied", async ({
  page,
  open,
}) => {
  await open("input-group-state")
  const input = page.getByRole("textbox", { name: "Name" })
  await input.pressSequentially("ab")
  await expect(input).toHaveValue("ab")
  await expect(input).toHaveClass("filled")
  await input.press("Backspace")
  await input.press("Backspace")
  await expect(input).toHaveValue("")
  await expect(page.locator("output")).toHaveText("")
  await expect(input).toHaveClass("empty")
})

test("the group still hears typing when the app stops the event", async ({
  page,
  open,
}) => {
  await open("input-group-state", { stop: "" })
  const input = page.getByRole("textbox", { name: "Name" })
  await input.pressSequentially("ab")
  await expect(input).toHaveClass("filled")
  await input.press("Backspace")
  await input.press("Backspace")
  await expect(input).toHaveClass("empty")
})
